import {
  BackSide, BufferGeometry, Color, DataTexture, DoubleSide, Float32BufferAttribute, Group, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, RepeatWrapping,
  Scene, ShaderMaterial, SphereGeometry, Vector3,
} from 'three'
import { skyAt, type Sky } from '../sky'
import { createMirror, pondLayer } from './mirror'
import { centre, lagoon, mysticLagoon } from '../country'
import { natural } from '../landform'
import { crests, mountains, rise, tall } from './mountains'

const atmosphere = `
  uniform vec3 horizonColor;
  uniform vec3 zenithColor;
  uniform vec3 glowColor;
  uniform vec3 light;
  uniform vec3 shade;
  uniform vec3 mist;
  uniform float cover;
  uniform float haze;
  uniform float stars;
  uniform float rainbow;
  uniform vec3 sun;
  uniform float clockTime;
  uniform sampler2D noiseMap;
  varying vec3 point;
  vec3 spectrum(float t) {
    // Vivid 6-band rainbow palette from violet (0) to red (1).
    vec3 c = clamp(abs(mod(t * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.);
    return c * c * (3. - 2. * c);
  }
  vec3 sky(vec3 ray) {
    float y=max(ray.y,0.);
    vec3 tint=mix(horizonColor,zenithColor,1.-exp(-4.6*y));
    float alignment=max(dot(ray,sun),0.);
    // A band of warm light hugs the horizon on the side of the sun.
    float band=exp(-7.*y)*pow(.5+.5*dot(normalize(ray.xz+.0001),normalize(sun.xz+.0001)),3.);
    vec3 col=tint+glowColor*(.42*pow(alignment,9.)+.5*band)*(1.-.8*cover);
    if(rainbow>.005&&ray.y>0.){
      vec3 anti=normalize(vec3(-sun.x,-.18,-sun.z));
      float ang=acos(clamp(dot(ray,anti),-1.,1.));
      float p=(ang-.66)/.115;
      float arc=smoothstep(0.,.18,p)*smoothstep(1.,.82,p);
      float s=(ang-.84)/.13;
      float arc2=smoothstep(0.,.22,s)*smoothstep(1.,.78,s);
      float fade=rainbow*smoothstep(.01,.14,ray.y)*(1.-.32*cover);
      col+=spectrum(clamp(p,0.,1.))*arc*fade*.52;
      col+=spectrum(1.-clamp(s,0.,1.))*arc2*fade*.16;
    }
    return col;
  }
`

const skyFragment = atmosphere + `
  float hash(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  void main(){
    vec3 ray=normalize(point-cameraPosition);
    vec3 color=sky(ray);
    float alignment=max(dot(ray,sun),0.);
    // Disc of the sun, or of the moon after dark.
    color+=mix(vec3(1.,.86,.62)*2.2,vec3(.82,.88,1.)*.95,stars)*smoothstep(.9992,.99945,alignment)*(1.-cover*.85);
    if(stars>.01&&ray.y>0.){
      vec3 cell=floor(ray*210.);
      float star=step(.9972,hash(cell));
      float twinkle=.65+.35*sin(clockTime*2.4+hash(cell+3.)*40.);
      vec3 centre=fract(ray*210.)-.5;
      color+=vec3(.85,.92,1.)*star*twinkle*smoothstep(.42,.05,length(centre))*stars*smoothstep(.02,.25,ray.y)*(1.-cover);
      // Glowing comets gliding across the starry night sky with shimmering tails.
      for(int k=0;k<2;k++){
        float period=k==0 ? 8.5 : 13.5;
        float offset=k==0 ? 1.2 : 6.1;
        float tm=clockTime+offset;
        float id=floor(tm/period);
        float ph=fract(tm/period);
        float active=smoothstep(0.,.06,ph)*smoothstep(.34,.24,ph);
        if(active>.001){
          float progress=clamp(ph/.34,0.,1.);
          float az=hash(vec3(id,float(k)*17.3,4.1))*6.2831853;
          float el=.36+hash(vec3(id,float(k)*9.7,8.3))*.44;
          vec3 startDir=normalize(vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)));
          vec3 east=normalize(vec3(-sin(az),0.,cos(az)));
          float side=hash(vec3(id,2.7,float(k)))>.5 ? 1. : -1.;
          vec3 glide=normalize(east*side*.86+vec3(0.,-.42,0.)-startDir*dot(east*side*.86+vec3(0.,-.42,0.),startDir));
          vec3 head=normalize(startDir+glide*(progress*.56));
          vec3 tail=normalize(startDir+glide*(max(0.,progress*.56-.2)));
          vec3 seg=head-tail;
          float lenSq=max(dot(seg,seg),1e-5);
          float along=clamp(dot(ray-tail,seg)/lenSq,0.,1.);
          float perp=length(ray-(tail+seg*along));
          float dHead=length(ray-head);
          float coma=exp(-dHead*175.)*2.4+exp(-dHead*42.)*.45;
          float streak=exp(-perp*280.)*pow(along,2.2)*smoothstep(0.,.14,along)*1.35;
          float shimmer=.82+.18*sin(clockTime*18.+along*32.+id*5.);
          vec3 cometCol=mix(vec3(.58,.86,1.),vec3(1.,.96,.84),pow(along,1.6));
          color+=cometCol*(coma+streak*shimmer)*active*stars*smoothstep(.04,.22,ray.y)*(1.-cover);
        }
      }
    }
    vec2 uv=ray.xz/(max(ray.y,.01)+.13)*.024;
    uv.x+=clockTime*.00034;
    float vapor=texture2D(noiseMap,uv).r*.54
      +texture2D(noiseMap,uv*2.17).r*.26
      +texture2D(noiseMap,uv*5.1).r*.14
      +texture2D(noiseMap,uv*12.).r*.06;
    float edge=mix(.56,.26,cover);
    float cloud=smoothstep(edge,edge+mix(.05,.2,cover),vapor)*smoothstep(mix(.05,-.04,cover),mix(.3,.12,cover),ray.y);
    float body=smoothstep(edge,edge+.24,vapor);
    vec3 dark=mix(shade*vec3(.74,.8,.88),mist*.72,cover);
    vec3 bright=mix(light,mist*1.06,cover*.85);
    vec3 white=mix(bright,dark,mix(1.-body,body*.62,cover));
    white+=glowColor*pow(alignment,5.)*.5*(1.-cover);
    color=mix(color,white,cloud*mix(.93,1.,cover));
    color=mix(color,mist,haze*smoothstep(.36,.0,ray.y));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`

const lakeFragment = atmosphere + `
  uniform sampler2D profile;
  uniform sampler2D mirrorMap;
  uniform mat4 mirrorMatrix;
  uniform float mirrorOn;
  uniform float level;
  varying float deep;
  void main(){
    vec3 ray=normalize(point-cameraPosition);
    float far=length(point.xz-cameraPosition.xz);
    // Four trains of ripples crossing each other, no two the same size or speed.
    vec2 at=point.xz;
    vec4 swell=texture2D(noiseMap,at*vec2(.0091,.031)+clockTime*vec2(.004,.009));
    vec4 cross=texture2D(noiseMap,mat2(.8,.6,-.6,.8)*at*vec2(.021,.047)-clockTime*vec2(.009,.006));
    vec4 chops=texture2D(noiseMap,mat2(.6,-.8,.8,.6)*at*vec2(.083,.12)+clockTime*vec2(.021,-.016));
    vec4 fizz=texture2D(noiseMap,at*vec2(.31,.38)-clockTime*vec2(.05,.043));
    float near=exp(-far*.03);
    vec2 tilt=(swell.rg-.5)*.9+(cross.gb-.5)*.7+(chops.br-.5)*(.25+.45*near)+(fizz.rb-.5)*.5*near;
    float ripple=swell.r-.5, chop=cross.r-.5;
    float wave=floor((ripple+.52*chop+.3*(chops.r-.5)*near)*9.)/9.;
    float slope=-ray.y;
    vec3 reflected=vec3(ray.x+.05*tilt.x,slope+.05*abs(tilt.y)+.05*wave,ray.z+.03*tilt.y);
    vec3 color=sky(reflected);
    // Intersect the reflected sightline with the approximate crest of
    // each range. Sample the same painted profiles as the terrain mesh.
    vec2 origin=cameraPosition.xz-vec2(${centre.x.toFixed(1)},${centre.z.toFixed(1)});
    vec2 dir=normalize(reflected.xz+vec2(.00001,0.));
    float along=dot(origin,dir);
    for(int i=2;i>=0;i--){
      float radius=i==2 ? ${crests[2]!.toFixed(1)} : i==1 ? ${crests[1]!.toFixed(1)} : ${crests[0]!.toFixed(1)};
      float dist=sqrt(radius*radius-dot(origin,origin)+along*along)-along;
      vec2 hit=origin+dir*dist;
      float u=atan(hit.x,-hit.y)/6.2831853;
      float peak=texture2D(profile,vec2(u,.5))[i]*${(85 * rise).toFixed(1)};
      float height=dist*reflected.y/max(length(reflected.xz),.01)-(cameraPosition.y-level);
      vec3 ridge=vec3(.088,.19,.207)+float(i)*vec3(.116,.135,.155);
      ridge+=smoothstep(${(67 * tall).toFixed(1)},${(80 * tall).toFixed(1)},height)*.4;
      ridge=mix(ridge*mix(shade,light,.45),mist,min(1.,.12+.75*haze));
      color=mix(color,ridge,1.-smoothstep(peak-14.,peak+14.,height));
    }
    vec3 water=mix(vec3(.006,.22,.345),vec3(.025,.65,.55),SHOAL);
    water*=mix(shade,light,.55)*mix(1.,.72,cover);
    // Bridge, boats and houses on the shore, drawn out and broken up by the ripples.
    if(mirrorOn>.5){
      vec4 seen=mirrorMatrix*vec4(point,1.);
      vec2 spot=seen.xy/seen.w+tilt*vec2(.012,.03)*(.35+9./(9.+far));
      vec4 mirrored=texture2D(mirrorMap,clamp(spot,.002,.998));
      color=mix(color,mirrored.rgb/max(mirrored.a,.001),mirrored.a);
    }
    // Looking down you see into the water; towards the far shore it turns into a mirror.
    vec3 normal=normalize(vec3(.16*tilt.x,1.,.16*tilt.y));
    float facing=max(0.,dot(-ray,normal));
    float mirrorness=.03+.8*pow(1.-facing,5.);
    water*=.82+.36*(tilt.x+tilt.y)*near+.18*facing;
    color=mix(water,color,mirrorness);
    // Path of the sun, or of the moon: every ripple flashes when it faces the right way.
    vec3 bounce=reflect(ray,normalize(vec3(.3*tilt.x,1.,.3*tilt.y)));
    float path=pow(max(0.,dot(bounce,sun)),160.);
    float sparkle=smoothstep(.3,.5,wave)*(1.-.85*cover);
    color+=wave*.03*light+(glowColor+.3*light)*(1.-.9*cover)*(1.5*path+.2*sparkle*pow(max(0.,dot(normalize(reflected),sun)),12.));
    // Small waves run up the beach, break into foam and thin out over the stones.
    float swash=sin(deep*24.+clockTime*1.3+6.*cross.r+4.*swell.r);
    float foam=max(smoothstep(.5,.95,swash)*smoothstep(SURF,.04,deep),smoothstep(.07,.015,deep+.03*(chops.r-.5)))*smoothstep(-.02,.015,deep);
    color=mix(color,vec3(.93,.98,1.)*mix(shade,light,.75),.72*foam*(.6+.8*fizz.r));
    color=mix(color,mist,haze*smoothstep(30.,520.,far));
    gl_FragColor=vec4(color,smoothstep(-.03,.03,deep)*max(mix(.38,1.,smoothstep(.03,DEPTH,deep)),.85*foam));
    #include <colorspace_fragment>
  }
`

// Water over a known bottom: `deep` is what lies between the surface and the ground.
function sheet(columns: number, rows: number, at: (i: number, j: number) => [x: number, z: number], level: number, round = false) {
  const positions: number[] = [], deep: number[] = [], index: number[] = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const [x, z] = at(i, j)
    positions.push(x, level, z)
    deep.push(level - natural(x, z))
    if (j && (i || round)) {
      const a = j * columns + i, b = j * columns + (i + columns - 1) % columns
      index.push(b - columns, b, a - columns, b, a, a - columns)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('depth', new Float32BufferAttribute(deep, 1))
  geometry.setIndex(index)
  return geometry
}

function tile(bytes: Uint8Array, height: number) {
  const texture = new DataTexture(bytes, bytes.length/(4*height), height)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = texture.minFilter = LinearFilter
  // Far ripples blur together instead of shimmering.
  if (height > 1) {
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
  }
  texture.needsUpdate = true
  return texture
}

export function createVista(scene: Scene, { mirror = true } = {}) {
  // The caller owns attachment, fog and lighting.
  void scene
  const root = new Group()
  const clockTime = { value: 0 }
  // One palette for the dome, the ridges and the water.
  const palette = {
    sun: { value: new Vector3() }, horizonColor: { value: new Color() }, zenithColor: { value: new Color() },
    glowColor: { value: new Color() }, light: { value: new Color() }, shade: { value: new Color() }, mist: { value: new Color() },
    cover: { value: 0 }, haze: { value: 0 }, stars: { value: 0 }, rainbow: { value: 0 },
  }
  const { mesh, profiles } = mountains(palette)
  // Fixed grain tile, shared by cloud edges and the two ripple scales.
  const bytes = new Uint8Array(64*64*4)
  let seed = 37
  for (let i=0; i<bytes.length; i+=4) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    bytes[i] = seed >>> 24
    bytes[i+1] = seed >>> 16
    bytes[i+2] = Math.imul(seed,2654435761) >>> 24
  }
  const uniforms = {
    ...palette, clockTime,
    noiseMap: { value: tile(bytes,64) },
    profile: { value: tile(profiles,1) },
  }
  const vertexShader = `
    varying vec3 point;
    void main(){
      point=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`
  // Still water at one level. `shoal` says where it turns shallow, 0..1, and `near` from where its reflections are worth drawing.
  function water(geometry: BufferGeometry, level: number, shoal: string, near: (eye: Vector3) => boolean, layer?: number, calm = false) {
    const fragment = lakeFragment.replace('SHOAL', shoal).replace('SURF', calm ? '.14' : '.5').replace('DEPTH', calm ? '.28' : '.95')
    const mesh = new Mesh(geometry, new ShaderMaterial({
      transparent: true, side: DoubleSide, fragmentShader: fragment,
      vertexShader: 'attribute float depth;\nvarying float deep;\n' + vertexShader.replace('point=', 'deep=depth;\n      point='),
    }))
    mesh.material.uniforms = {
      ...uniforms, level: { value: level }, ...mirror ? createMirror(mesh, level, near, layer) : {
        mirrorMap: { value: null }, mirrorMatrix: { value: new Matrix4() }, mirrorOn: { value: 0 },
      },
    }
    return mesh
  }
  // From far inland the lake is a sliver: no need to look.
  // Fine rows at the villa, then sample the island's beaches for the shallows and surf.
  const rows = [-29.6, ...Array.from({ length: 22 }, (_, i) => -30.4 - .5 * i), -44, -50, -60,
    ...Array.from({ length: 74 }, (_, i) => -104 - 4 * i), -670]
  const span = Array.from({ length: 344 }, (_, i) => -505 + 3 * i)
  const across = [-1278, -900, -640, ...span, 660, 920, 1322]
  const lake = water(sheet(across.length, rows.length, (i, j) => [across[i]!, rows[j]!], -.4), -.4,
    'max(smoothstep(-54.,-30.,point.z), 1. - smoothstep(.25, 4.5, deep))', eye => eye.z < 150)
  const { x, z, w, d, level } = lagoon, turns = 96
  const pond = water(sheet(turns, 22, (i, j) => {
    const a = i / turns * Math.PI * 2, r = j < 4 ? .18 * j : .62 + .026 * (j - 3)
    return [x + w * r * Math.cos(a), z + d * r * Math.sin(a)]
  }, level, true), level,
    `smoothstep(.45,.95,length((point.xz-vec2(${x.toFixed(1)},${z.toFixed(1)}))/vec2(${w.toFixed(1)},${d.toFixed(1)})))`,
    eye => Math.hypot(eye.x-x, eye.z-z) < 190, pondLayer, true)
  const mysticPond = water(sheet(72, 20, (i, j) => {
    const a = i / 72 * Math.PI * 2, r = j < 4 ? .18 * j : .62 + .032 * (j - 3)
    return [mysticLagoon.x + mysticLagoon.w * r * Math.cos(a), mysticLagoon.z + mysticLagoon.d * r * Math.sin(a)]
  }, mysticLagoon.level, true), mysticLagoon.level,
    `smoothstep(.65,.98,length((point.xz-vec2(${mysticLagoon.x.toFixed(1)},${mysticLagoon.z.toFixed(1)}))/vec2(${mysticLagoon.w.toFixed(1)},${mysticLagoon.d.toFixed(1)})))`,
    () => false, undefined, false)
  const dome = new Mesh(new SphereGeometry(3000,32,20),new ShaderMaterial({
    uniforms, side: BackSide, depthWrite: false, fragmentShader: skyFragment,
    vertexShader: `
      varying vec3 point;
      void main(){
        point=cameraPosition+position;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
  }))
  dome.frustumCulled = false
  dome.renderOrder = 100
  root.add(mesh,lake,pond,mysticPond,dome)
  function paint(sky: Sky, rainbow = 0) {
    palette.sun.value.copy(sky.sun)
    palette.horizonColor.value.copy(sky.horizon)
    palette.zenithColor.value.copy(sky.zenith)
    palette.glowColor.value.copy(sky.glow)
    palette.light.value.copy(sky.light)
    palette.shade.value.copy(sky.shade)
    palette.mist.value.copy(sky.mist)
    palette.cover.value = sky.cover
    palette.haze.value = sky.haze
    palette.stars.value = sky.night
    palette.rainbow.value = rainbow
  }
  paint(skyAt(10))

  return { root, paint, update(seconds: number) { clockTime.value = seconds } }
}
