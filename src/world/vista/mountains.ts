import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'
import { centre } from '../country'
import { generator, patches } from '../growth'

// Elevations clockwise from north, every 10 degrees. The broken summit
// just east of north sits in the gap between the two wooded headlands.
const ranges = [
  [11,6,4,9,16,23,19,26,21,17,14,23,19,14,12,18,20,16,10,9,14,19,15,21,28,19,16,11,18,22,15,13,18,23,15,12],
  [23,18,16,24,30,28,41,33,28,36,34,29,42,38,26,33,35,28,21,26,30,36,31,26,34,42,38,31,25,31,40,36,31,26,34,29],
  [68,48,38,32,44,39,52,61,47,43,56,49,51,64,45,41,53,47,36,43,58,54,45,59,55,49,62,52,42,51,46,55,59,44,36,47],
]
const tau = Math.PI * 2
const count = 216

function elevation(layer: number, angle: number) {
  const row = ranges[layer]!
  const p = angle * row.length / tau
  const i = Math.floor(p)
  const mix = p - i
  if (layer === 2 && Math.cos(angle) > .93) {
    const distance = Math.acos(Math.cos(angle))
    return 68 - 100 * Math.max(0, distance - .022) + .79 * Math.sin(50 * angle)
  }
  const detail = Math.sin(29*angle) + .58*Math.sin(57*angle) + .31*Math.cos(124*angle)
  return row[i % row.length]! * (1-mix) + row[(i+1) % row.length]! * mix + (1+layer)*detail
}

// The ranges stand well outside the country, around its middle.
export const spread = 8.2, tall = 3.8, rise = 1.4 * tall
// Radius of the crest of each range, for the water that mirrors it.
export const crests = [132, 179, 255].map(r => r * spread)

export function mountains(uniforms: Record<string, { value: unknown }>) {
  const positions: number[] = []
  const indices: number[] = []
  const layers: number[] = []
  const profiles: number[] = []
  ranges.forEach((_, layer) => {
    const start = positions.length / 3
    const steps = 12
    for (let i = 0; i < count; i++) {
      const a = tau*i/count
      const peak = elevation(layer,a) * [.71,.77,1][layer]!
      const foot = (96 + 47*layer + 6*Math.sin(5*a+layer) + 3*Math.sin(13*a)) * spread
      // Set the northern foothills back across the channel. Keep the crest (and its reflection) in place.
      const channel = layer === 0 ? Math.max(0, Math.min(1, (Math.cos(a) - .85) / .1)) * 172 : 0
      profiles[i*4+layer] = Math.round(peak*3)
      profiles[i*4+3] = 255
      for (let j = 0; j <= steps; j++) {
        const t = (j + (j === steps || !j ? 0 : .36*Math.sin(i*71+j*43)))/steps
        const folds = Math.sin(47*a+2*t) + .6*Math.cos(85*a-t) + .44*Math.sin(157*a+4*t)
        const r = foot + channel*(1-t) + (layer === 2 ? 65 : 36)*t*spread + folds*7
        const h = peak*t + (folds + 1.7*Math.sin(i*.29+j*.91) + Math.cos(i*37+j*12))*(.48+layer*.6)*Math.sin(Math.PI*t)
        positions.push(centre.x+r*Math.sin(a), j === 0 ? -8 : h*rise, centre.z-r*Math.cos(a))
        layers.push(layer)
        if (j < steps) {
          const k = start+i*(steps+1)+j
          const next = start+(i+1)%count*(steps+1)+j
          indices.push(k,next,k+1,k+1,next,next+1)
        }
      }
    }
  })
  // Fir silhouettes in loose stands over the nearest wooded slopes, sized and spaced by chance.
  const luck = generator(31), at = (i: number, j: number, axis: number) => positions[3*((i%count)*13+j)+axis]!
  for (let n=0; n<count*42; n++) {
    const i = Math.floor(luck()*count), j = 1+Math.floor(luck()*11), u = luck(), v = luck(), size = 5+9*luck()**1.6
    const mix = (axis: number) => (at(i,j,axis)*(1-u)+at(i+1,j,axis)*u)*(1-v)+(at(i,j+1,axis)*(1-u)+at(i+1,j+1,axis)*u)*v
    const x = mix(0), y = mix(1), z = mix(2)
    if (patches(x,z,110,5) < .4) continue
    const a = tau*(i+u)/count, slim = .24+.13*luck(), start = positions.length/3
    for (const [width,height] of [[-slim,-.35],[slim,-.35],[.06*(luck()-.5),1]] as const) {
      const dx = size*width
      positions.push(x+dx*Math.cos(a)-1.2*Math.sin(a),y+height*size,z+dx*Math.sin(a)+1.2*Math.cos(a))
      layers.push(-1-.2*Math.cos(n*54+j))
    }
    indices.push(start,start+1,start+2)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('layer',new Float32BufferAttribute(layers,1))
  geometry.setIndex(indices)
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms,
    vertexShader: `
      attribute float layer;
      varying float band;
      varying vec3 point;
      void main(){
        point=position;
        band=layer;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying float band;
      varying vec3 point;
      uniform vec3 sun;
      uniform vec3 mist;
      uniform vec3 glowColor;
      uniform vec3 light;
      uniform vec3 shade;
      uniform float haze;
      void main(){
        vec3 n=normalize(cross(dFdx(point),dFdy(point)));
        float lit=clamp(dot(n,sun),0.,1.);
        float h=point.y/${rise.toFixed(3)};
        vec2 at=point.xz/4.;
        float grain=sin(at.x*.24+at.y*.16);
        float grove=sin(at.x*.27)+cos(at.y*.35)+grain;
        vec3 wood=mix(vec3(.013,.061,.071),vec3(.106,.24,.125),lit*.78+.09*grove);
        vec3 rock=mix(vec3(.064,.112,.247),vec3(.59,.37,.34),lit);
        vec3 base=mix(wood,rock,smoothstep(19.,31.,h+grove+7.*(1.-n.y)));
        float snow=smoothstep(39.,48.,h+grove*1.5+4.*(n.y-.44));
        base=mix(base,mix(vec3(.42,.65,.94),vec3(1.,.98,.9),lit),snow);
        if(band<0.) base=mix(vec3(.009,.046,.051),vec3(.064,.159,.088),.44+band*.29+.65*lit);
        base*=mix(shade,light,lit*.8+.2);
        // Low sunlight catches the upper slopes first, with cool shadows in the folds.
        float lowSun=(1.-smoothstep(.05,.48,sun.y))*(1.-haze);
        base+=glowColor*lowSun*lit*smoothstep(5.,42.,h)*.24;
        float veil=.08+.13*max(band,0.)+.12*exp(-max(h,0.)*.13);
        veil+=.24*smoothstep(18.,83.,cameraPosition.y)*(1.-smoothstep(6.,48.,h));
        veil=mix(veil,1.,haze*(.62+.12*max(band,0.)+.3*exp(-max(h,0.)*.05)));
        gl_FragColor=vec4(mix(base,mist,min(veil,1.)),1.);
        #include <colorspace_fragment>
      }`,
  })
  return { mesh: new Mesh(geometry,material), profiles: new Uint8Array(profiles) }
}
