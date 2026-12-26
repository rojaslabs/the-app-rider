import { parkedCars } from './cars'
import { createCountryside } from './countryside'
import { smooth } from './country'
import { groundMesh } from './ground'
import { inPlot } from './plot'
import { DirectionalLight, Fog, Group, HemisphereLight, Vector3, type Scene } from 'three'
import { climate } from './climate'
import type { Point, World } from '../core/contracts'
import { landscape } from './landscape'
import { createKit, painter } from './palette'
import { places } from './places'
import { woods } from './outland'
import { middleOf, outskirts } from './outskirts'
import { sketchTree } from './sketch'
import { roadMesh, stretches } from './roadmesh'
import { roadSigns } from './signs'
import { skyAt, type Sky } from './sky'
import { terrain } from './terrain'
import { shopSigns } from './shops'
import { village } from './village'

export { roads, type Road } from './terrain'

type Options = Pick<Parameters<typeof createCountryside>[0], 'light' | 'dress' | 'dropped'>
export type Scenery = World & {
  setSky(sky: Sky, focus?: { x: number, y: number, z: number }, wet?: number): void
  // Brings the country around the rider up to date, for `budget` milliseconds at most.
  explore(at: Point, budget?: number): boolean
}

const small = new Set(['tuft', 'bud', 'litter'])

export function createWorld(scene: Scene, options: Options = {}): Scenery {
  const root = new Group()
  const { brush, finish } = painter(root)
  landscape(brush)
  village(brush)
  finish()
  const lawn = root.children.filter(node => small.has(node.name))
  const kit = createKit(), country = createCountryside({ kit, ...options })
  const around = outskirts(kit)
  root.add(around, country.root)
  // Blades and petals of the villa disappear at the distance where they no longer cover a pixel, and
  // from the other side of the valley its woods are only sketched.
  const areas = around.children.flatMap(area => {
    const spot = area.userData.spot as Point | undefined
    if (!spot) return []
    const own = woods.filter(tree => { const at = middleOf(tree.x, tree.z); return at.x === spot.x && at.z === spot.z })
    return [{ area, spot, nodes: area.children.filter(node => small.has(node.name)), rough: country.distant(draw => { for (const tree of own) sketchTree(draw, tree) }) }]
  })
  function thin(at: Point) {
    for (const { area, spot, nodes, rough } of areas) {
      const away = Math.hypot(at.x - spot.x, at.z - spot.z)
      area.visible = away < 138
      rough?.show(!area.visible)
      if (!options.light) for (const node of nodes) node.visible = away < 86
    }
    const near = Math.hypot(Math.max(0, Math.abs(at.x - 22) - 50), Math.max(0, Math.abs(at.z - 14) - 45)) < 88
    if (!options.light) for (const node of lawn) node.visible = near
  }
  if (typeof document !== 'undefined') root.add(shopSigns(), roadSigns())
  const mist = new Fog(0xffffff, 30, 800)
  scene.background = mist.color
  scene.fog = mist
  const sun = new DirectionalLight()
  sun.castShadow = true
  const reach = 50
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 190 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = .055
  sun.shadow.bias = -.00045
  sun.shadow.radius = 2.2
  const fill = new HemisphereLight()
  root.add(groundMesh(), ...stretches.filter(inPlot).map(roadMesh), parkedCars(), sun, sun.target, fill)

  const right = new Vector3(), above = new Vector3(), centre = new Vector3(), shadowSun = new Vector3()
  // Light, fog and wet ground for one moment. Shadows are drawn around the rider.
  function setSky(sky: Sky, focus: { x: number, y: number, z: number } = { x: 22, y: 0, z: 8 }, wet = sky.rain) {
    mist.color.copy(sky.mist)
    mist.near = 34 - 24 * sky.haze
    // On a clear day the hills across the valley are as crisp as the mountains behind them.
    const altitude = smooth((focus.y - 18) / 65)
    mist.far = 190 + 3000 * (1 - sky.haze) ** 3 / (1 + 2.4 * altitude)
    sun.color.copy(sky.key)
    sun.intensity = sky.keyPower
    fill.color.copy(sky.above)
    fill.groundColor.copy(sky.below)
    fill.intensity = sky.fillPower
    // Hold the shadow frustum orientation steady until the sun has moved ~0.25 deg; otherwise
    // tiny per-frame sun rotations cause texels to shimmer far from the world origin.
    if (shadowSun.lengthSq() === 0 || shadowSun.dot(sky.sun) < .99999) shadowSun.copy(sky.sun).normalize()
    // Move in whole shadow texels along the exact light-camera axes so edges never crawl while riding.
    const texel = 2 * reach / sun.shadow.mapSize.x
    right.set(shadowSun.z, 0, -shadowSun.x).normalize()
    above.crossVectors(shadowSun, right)
    centre.set(focus.x, focus.y, focus.z)
    const u = Math.round(centre.dot(right) / texel) * texel
    const v = Math.round(centre.dot(above) / texel) * texel
    const w = Math.round(centre.dot(shadowSun) / texel) * texel
    centre.copy(shadowSun).multiplyScalar(w).addScaledVector(right, u).addScaledVector(above, v)
    sun.target.position.copy(centre)
    sun.position.copy(centre).addScaledVector(shadowSun, 95)
    climate.wet.value = wet
    climate.rain.value = sky.rain
    climate.night.value = sky.night
    climate.sheen.value.copy(sky.horizon).lerp(sky.zenith, .3)
  }
  setSky(skyAt(9.5))
  return { ...terrain, places, root, setSky, explore(at, budget) {
    thin(at)
    return country.update(at, budget, mist.far + 30)
  } }
}
