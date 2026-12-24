import { parkedCars } from './cars'
import { groundMesh } from './ground'
import { DirectionalLight, Fog, Group, HemisphereLight, Vector3, type Scene } from 'three'
import { climate } from './climate'
import type { World } from '../core/contracts'
import { landscape } from './landscape'
import { painter } from './palette'
import { places } from './places'
import { outskirts } from './outskirts'
import { roadMeshes } from './roadmesh'
import { roadSigns } from './signs'
import { skyAt, type Sky } from './sky'
import { terrain } from './terrain'
import { shopSigns } from './shops'
import { village } from './village'

export { roads, type Road } from './terrain'

export function createWorld(scene: Scene): World & { setSky(sky: Sky, focus?: { x: number, y: number, z: number }, wet?: number): void } {
  const root = new Group()
  const { brush, finish } = painter(root)
  landscape(brush)
  village(brush)
  finish()
  const far = outskirts()
  root.add(far)
  if (typeof document !== 'undefined') root.add(shopSigns(), roadSigns())
  const mist = new Fog(0xffffff, 30, 420)
  scene.background = mist.color
  scene.fog = mist
  const sun = new DirectionalLight()
  sun.castShadow = true
  const reach = 58
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 190 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(3072, 3072)
  sun.shadow.normalBias = .045
  sun.shadow.bias = -.00045
  sun.shadow.radius = 1.35
  const fill = new HemisphereLight()
  root.add(groundMesh(), ...roadMeshes(), parkedCars(), sun, sun.target, fill)

  const right = new Vector3(), above = new Vector3(), centre = new Vector3()
  // Light, fog and wet ground for one moment. Shadows are drawn around the rider.
  function setSky(sky: Sky, focus: { x: number, y: number, z: number } = { x: 22, y: 0, z: 8 }, wet = sky.rain) {
    mist.color.copy(sky.mist)
    mist.near = 34 - 24 * sky.haze
    mist.far = 520 - 330 * sky.haze
    sun.color.copy(sky.key)
    sun.intensity = sky.keyPower
    fill.color.copy(sky.above)
    fill.groundColor.copy(sky.below)
    fill.intensity = sky.fillPower
    // Move in whole shadow texels, or edges would crawl while riding.
    const texel = 2 * reach / sun.shadow.mapSize.x
    right.set(-sky.sun.z, 0, sky.sun.x).normalize()
    above.crossVectors(sky.sun, right)
    centre.set(focus.x, focus.y, focus.z)
    const u = Math.round(centre.dot(right) / texel) * texel, v = Math.round(centre.dot(above) / texel) * texel
    centre.copy(sky.sun).multiplyScalar(new Vector3(focus.x, focus.y, focus.z).dot(sky.sun)).addScaledVector(right, u).addScaledVector(above, v)
    sun.target.position.copy(centre)
    sun.position.copy(centre).addScaledVector(sky.sun, 95)
    climate.wet.value = wet
    climate.rain.value = sky.rain
    climate.night.value = sky.night
    climate.sheen.value.copy(sky.horizon).lerp(sky.zenith, .3)
  }
  setSky(skyAt(9.5))
  return { ...terrain, places, root, setSky }
}
