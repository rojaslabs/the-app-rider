import {
  BackSide, DataTexture, Group, LinearFilter, Mesh, PlaneGeometry, RepeatWrapping,
  Scene, ShaderMaterial, SphereGeometry, Vector3,
} from 'three'
import { mountains } from './mountains'

const atmosphere = `
  uniform float day;
  uniform vec3 sun;
  uniform float clockTime;
  uniform sampler2D noiseMap;
  varying vec3 point;
  vec3 sky(vec3 ray) {
    float y=max(ray.y,0.);
    vec3 horizon=mix(vec3(.84,.93,.94),vec3(1.,.64,.37),day);
    vec3 blue=mix(vec3(.075,.39,.75),vec3(.18,.23,.49),day);
    vec3 tint=mix(horizon,blue,1.-exp(-3.4*y));
    float alignment=max(dot(ray,sun),0.);
    return tint+vec3(1.,.79,.52)*(.35*pow(alignment,10.)+2.*pow(alignment,850.));
  }
`

const skyFragment = atmosphere + `
  void main(){
    vec3 ray=normalize(point-cameraPosition);
    vec2 uv=ray.xz/(max(ray.y,.01)+.13)*.024;
    uv.x+=clockTime*.00024;
    float vapor=texture2D(noiseMap,uv).r*.54
      +texture2D(noiseMap,uv*2.17).r*.26
      +texture2D(noiseMap,uv*5.1).r*.14
      +texture2D(noiseMap,uv*12.).r*.06;
    float cloud=smoothstep(.535,.665,vapor)*smoothstep(.05,.3,ray.y);
    vec3 white=mix(vec3(.72,.81,.88),vec3(1.,.98,.93),smoothstep(.56,.76,vapor));
    white*=mix(vec3(1.),vec3(1.,.78,.63),day);
    gl_FragColor=vec4(mix(sky(ray),white,cloud*.93),1.);
    #include <colorspace_fragment>
  }
`

const lakeFragment = atmosphere + `
  uniform sampler2D profile;
  void main(){
    vec3 ray=normalize(point-cameraPosition);
    vec2 uv=point.xz*vec2(.009,.041);
    float ripple=texture2D(noiseMap,uv+clockTime*vec2(.004,.009)).r-.5;
    float chop=texture2D(noiseMap,uv*2.7-clockTime*vec2(.011,.018)).r-.5;
    float wave=ripple+.52*chop;
    float slope=-ray.y;
    vec3 reflected=vec3(ray.x+.028*chop,slope+.084*wave,ray.z);
    vec3 color=sky(reflected);
    // Intersect the reflected sightline with the approximate crest of
    // each range. Sample the same painted profiles as the terrain mesh.
    vec2 origin=cameraPosition.xz-vec2(22.,10.);
    vec2 dir=normalize(reflected.xz+vec2(.00001,0.));
    float along=dot(origin,dir);
    for(int i=2;i>=0;i--){
      float radius=132.+47.*float(i);
      float dist=sqrt(radius*radius-dot(origin,origin)+along*along)-along;
      vec2 hit=origin+dir*dist;
      float u=atan(hit.x,-hit.y)/6.2831853;
      float peak=texture2D(profile,vec2(u,.5))[i]*85.;
      float height=dist*reflected.y/max(length(reflected.xz),.01)-(cameraPosition.y+.4);
      vec3 ridge=vec3(.088,.19,.207)+float(i)*vec3(.116,.135,.155);
      ridge+=smoothstep(48.,57.,height)*.4;
      ridge*=mix(vec3(1.),vec3(1.45,.86,.74),day);
      color=mix(color,ridge,1.-smoothstep(peak-1.,peak+1.,height));
    }
    vec3 water=mix(vec3(.012,.173,.197),vec3(.045,.45,.39),smoothstep(-54.,-30.,point.z));
    water*=mix(vec3(1.),vec3(1.,.69,.68),day);
    float sparkle=smoothstep(.51,.66,wave);
    float glint=pow(max(0.,dot(normalize(reflected),sun)),24.);
    color=mix(water,color,.18+.69*pow(1.-slope,4.));
    color+=wave*.041+vec3(1.,.92,.72)*sparkle*(.44+3.*glint);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }
`

function tile(bytes: Uint8Array, height: number) {
  const texture = new DataTexture(bytes, bytes.length/(4*height), height)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function createVista(scene: Scene) {
  // The caller owns attachment, fog and lighting.
  void scene
  const root = new Group()
  const day = { value: 0 }
  const sun = { value: new Vector3() }
  const clockTime = { value: 0 }
  const { mesh, profiles } = mountains(day, sun)
  // Fixed grain tile, shared by cloud edges and the two ripple scales.
  const bytes = new Uint8Array(64*64*4)
  let seed = 37
  for (let i=0; i<bytes.length; i+=4) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    bytes[i] = seed >>> 24
  }
  const uniforms = {
    day, sun, clockTime,
    noiseMap: { value: tile(bytes,64) },
    profile: { value: tile(profiles,1) },
  }
  const vertexShader = `
    varying vec3 point;
    void main(){
      point=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`
  const lake = new Mesh(new PlaneGeometry(640,320),new ShaderMaterial({
    uniforms, vertexShader, fragmentShader: lakeFragment,
  }))
  lake.rotation.x = -Math.PI/2
  lake.position.set(22,-.4,-190)
  const dome = new Mesh(new SphereGeometry(330,32,20),new ShaderMaterial({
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
  root.add(mesh,lake,dome)
  function setDaylight(progress: number) {
    const t = day.value = Math.max(0,Math.min(progress,1))
    sun.value.set(36-78*t,64-42*t,27).normalize()
  }
  setDaylight(0)

  return { root, setDaylight, update(seconds: number) { clockTime.value = seconds } }
}
