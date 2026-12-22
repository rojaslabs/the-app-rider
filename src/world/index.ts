import {
  BackSide, Color, DirectionalLight, Fog, Group, HemisphereLight,
  Mesh, ShaderMaterial, SphereGeometry, type Scene,
} from 'three'
import type { World } from '../core/contracts'
import { landscape } from './landscape'
import { painter } from './palette'
import { places } from './places'
import { terrain } from './terrain'
import { village } from './village'

export { roads, type Road } from './terrain'

export function createWorld(scene: Scene): World {
  const root = new Group()
  const { brush, finish } = painter(root)
  landscape(brush)
  village(brush)
  finish()
  const horizon = new Color()
  const zenith = new Color()
  scene.background = horizon
  const mist = new Fog(0xffffff, 35, 187)
  scene.fog = mist
  const sky = new Mesh(new SphereGeometry(1, 32, 16), new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { horizon: { value: horizon }, zenith: { value: zenith } },
    vertexShader: `
      varying float altitude;
      void main(){
        altitude = position.y;
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww;
      }`,
    fragmentShader: `
      varying float altitude;
      uniform vec3 horizon, zenith;
      void main(){
        gl_FragColor = vec4(mix(horizon, zenith, smoothstep(0., .34, altitude)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  sky.frustumCulled = false
  sky.renderOrder = -1
  const sun = new DirectionalLight()
  sun.target.position.set(22, 0, 8)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, far: 155 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = .045
  sun.shadow.bias = -.0002
  sun.shadow.radius = 2
  const fill = new HemisphereLight('#e0f5ff', '#ffdcbb', 1.77)
  root.add(sky, sun, sun.target, fill)
  const evening = new Color('#ff9760')
  const dusk = new Color('#667abc')
  const peach = new Color('#ffcb99')
  function setDaylight(progress: number) {
    const t = Math.min(1, Math.max(0, progress))
    horizon.set('#fff9df').lerp(peach, t)
    zenith.set('#59b9f3').lerp(dusk, t)
    mist.color.copy(horizon)
    sun.position.set(58 - 78 * t, 64 - 42 * t, 35)
    sun.color.set('#fff0d8').lerp(evening, t)
    sun.intensity = 2.08 - .36 * t
    fill.intensity = 1.77 - .51 * t
  }
  setDaylight(0)
  return { ...terrain, places, root, setDaylight }
}
