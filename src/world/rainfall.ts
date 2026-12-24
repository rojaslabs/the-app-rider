import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3, type Camera } from 'three'
import { climate } from './climate'

// Streaks in a box that travels with the camera. Every drop is placed in the vertex shader.
export function createRainfall(drops = 2600) {
  const geometry = new InstancedBufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 0, 1, 0]), 3))
  const seeds = new Float32Array(drops * 4)
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random()
  geometry.setAttribute('seed', new InstancedBufferAttribute(seeds, 4))
  geometry.instanceCount = drops
  const eye = { value: new Vector3() }, drift = { value: new Vector3() }
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { eye, drift, seconds: climate.seconds, rain: climate.rain, sheen: climate.sheen },
    vertexShader: `
      attribute vec4 seed;
      uniform vec3 eye;
      uniform vec3 drift;
      uniform float seconds;
      uniform float rain;
      varying float alpha;
      const vec3 room = vec3(30., 17., 30.);
      void main() {
        vec3 fall = vec3(1.7, -15. - 5. * seed.w, .6);
        vec3 at = seed.xyz * room + fall * seconds;
        at = mod(at - eye, room) - room * .5 + eye;
        // Streaks follow the drop as the rider sees it.
        vec3 along = normalize(fall - drift);
        vec3 toEye = at - cameraPosition;
        vec3 wide = normalize(cross(along, toEye));
        float far = length(toEye);
        alpha = step(seed.w * .999, rain) * smoothstep(1.2, 3.5, far) * smoothstep(16., 8., far);
        at += wide * position.x * (.0035 + far * .0008) - along * position.y * (.5 + .25 * seed.x);
        alpha *= 1. - position.y * .85;
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
      }`,
    fragmentShader: `
      uniform vec3 sheen;
      varying float alpha;
      void main() {
        gl_FragColor = vec4(sheen * 1.1 + .12, alpha * .42);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 200
  return {
    mesh,
    update(camera: Camera, velocity: Vector3) {
      mesh.visible = climate.rain.value > .02
      eye.value.copy(camera.position)
      drift.value.copy(velocity)
    },
  }
}
