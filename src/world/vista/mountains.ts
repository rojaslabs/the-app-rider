import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, Vector3 } from 'three'

// Elevations clockwise from north, every 10 degrees. The broken summit
// just east of north sits in the gap between the two wooded headlands.
const ranges = [
  [11,6,4,9,16,23,19,26,21,17,14,23,19,14,12,18,20,16,10,9,14,19,15,21,28,19,16,11,18,22,15,13,18,23,15,12],
  [23,18,16,24,30,28,41,33,28,36,34,29,42,38,26,33,35,28,21,26,30,36,31,26,34,42,38,31,25,31,40,36,31,26,34,29],
  [42,65,54,38,44,39,52,61,47,43,56,49,51,64,45,41,53,47,36,43,58,54,45,59,55,49,62,52,42,51,46,55,59,44,51,40],
]
const tau = Math.PI * 2
const count = 576

function elevation(layer: number, angle: number) {
  const row = ranges[layer]!
  const p = angle * row.length / tau
  const i = Math.floor(p)
  const mix = p - i
  const detail = Math.sin(29*angle) + .58*Math.sin(57*angle) + .31*Math.cos(124*angle)
  return row[i % row.length]! * (1-mix) + row[(i+1) % row.length]! * mix + (1+layer)*detail
}

export function mountains(day: { value: number }, sun: { value: Vector3 }) {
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
      const foot = 96 + 47*layer + 6*Math.sin(5*a+layer) + 3*Math.sin(13*a)
      profiles[i*4+layer] = Math.round(peak*3)
      profiles[i*4+3] = 255
      for (let j = 0; j <= steps; j++) {
        const t = (j + (j === steps || !j ? 0 : .36*Math.sin(i*71+j*43)))/steps
        const folds = Math.sin(47*a+2*t) + .6*Math.cos(85*a-t) + .44*Math.sin(157*a+4*t)
        const r = foot + 36*t + folds*2
        const h = peak*t + (folds + 1.7*Math.sin(i*.29+j*.91) + Math.cos(i*37+j*12))*(.48+layer*.6)*Math.sin(Math.PI*t)
        positions.push(22+r*Math.sin(a), j === 0 ? -3 : h, 10-r*Math.cos(a))
        layers.push(layer)
        if (j < steps) {
          const k = start+i*(steps+1)+j
          const next = start+(i+1)%count*(steps+1)+j
          indices.push(k,next,k+1,k+1,next,next+1)
        }
      }
    }
  })
  // Staggered fir silhouettes, batched with the nearest wooded slopes.
  for (let i=0; i<count; i++) {
    for (let j=1; j<=12; j++) {
      const k = 3*(i*13+j)
      const x = positions[k]!
      const y = positions[k+1]!
      const z = positions[k+2]!
      const a = tau*i/count
      const size = 1.8 + .55*Math.sin(i*71+j*23) + .46*Math.cos(i*37+j*19)
      for (const offset of [-.47,.47]) {
        const start = positions.length/3
        for (const [width,height] of [[-.34,-.35],[.34,-.35],[0,1]] as const) {
          const dx = offset + size*width
          positions.push(x+dx*Math.cos(a)-.32*Math.sin(a),y+height*size,z+dx*Math.sin(a)+.32*Math.cos(a))
          layers.push(-1-.2*Math.cos(i*54+j))
        }
        indices.push(start,start+1,start+2)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('layer',new Float32BufferAttribute(layers,1))
  geometry.setIndex(indices)
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { day, sun },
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
      uniform float day;
      uniform vec3 sun;
      void main(){
        vec3 n=normalize(cross(dFdx(point),dFdy(point)));
        float light=clamp(dot(n,sun),0.,1.);
        float h=point.y;
        float grain=fract(sin(dot(floor(point.xz*2.),vec2(13.7,71.3)))*789.2);
        float grove=sin(point.x*.7)+cos(point.z*1.4)+grain;
        vec3 wood=mix(vec3(.013,.061,.071),vec3(.106,.24,.125),light*.78+.09*grove);
        vec3 rock=mix(vec3(.064,.105,.17),vec3(.36,.32,.29),light);
        vec3 base=mix(wood,rock,smoothstep(19.,31.,h+grove+7.*(1.-n.y)));
        float snow=smoothstep(47.,49.,h+grove+13.*(n.y-.44));
        base=mix(base,mix(vec3(.49,.68,.85),vec3(1.,.98,.9),light),snow);
        base*=mix(vec3(1.),vec3(1.18,.78,.71),day);
        if(band<0.) base=mix(vec3(.009,.046,.051),vec3(.064,.159,.088),.44+band*.29+.65*light);
        vec3 mist=mix(vec3(.52,.77,.86),vec3(.94,.57,.41),day);
        float haze=.047+.145*max(band,0.)+.085*exp(-max(h,0.)*.13);
        gl_FragColor=vec4(mix(base,mist,haze),1.);
        #include <colorspace_fragment>
      }`,
  })
  return { mesh: new Mesh(geometry,material), profiles: new Uint8Array(profiles) }
}
