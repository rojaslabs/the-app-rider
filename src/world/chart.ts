import type { Point } from '../core/contracts'
import { beyond, lagoon, lagoonAt, mysticLagoon, mysticLagoonAt, mysticWood, smooth, woodland } from './country'
import { fieldsNear } from './fields'
import { patches } from './growth'
import { cityBodies } from './islandPlan'
import { natural } from './landform'
import { homes } from './layout'
import { landmarks } from './outland'

// Crisp cartographic land-cover palette (modern vector atlas style).
const meadow = [168, 206, 122], forest = [118, 168, 92], deepForest = [74, 126, 78], rock = [202, 194, 174], snow = [236, 242, 246], beach = [240, 224, 156]
const crops = { wheat: [232, 212, 136], lavender: [184, 162, 204], vine: [146, 178, 98], sunflower: [238, 214, 108] }

export const land = {
  height: ({ x, z }: Point) => natural(x, z),
  tint({ x, z }: Point): [number, number, number] {
    const field = fieldsNear(x, z).find(f => Math.abs(x - f.x) < f.w && Math.abs(z - f.z) < f.d)
    if (field) return crops[field.crop] as [number, number, number]
    const far = beyond(x, z), wild = woodland(x, z), mystic = mysticWood(x, z)
    const trees = Math.max(far * smooth((patches(x, z, 27, 1) - .5 + .3 * wild) / .2) * Math.min(1, .35 + wild) + (1 - far) * smooth((-40 - x) / 9), mystic)
    const alt = natural(x, z), bare = smooth((alt - 50) / 28) * (1 - mystic), cap = smooth((alt - 102) / 20), sand = smooth((-23 - z) / 4)
    return [0, 1, 2].map(k => {
      const green = meadow[k]! + (forest[k]! - meadow[k]!) * trees, shade = green + (deepForest[k]! - green) * mystic
      const high = shade + (rock[k]! - shade) * bare * .85, peak = high + (snow[k]! - high) * cap
      return peak + (beach[k]! - peak) * sand
    }) as [number, number, number]
  },
}

// Building footprints across Villa Junco, Isla Brisa and valley landmarks for crisp urban blocks on the map.
export const buildings: readonly { x: number, z: number, w: number, d: number }[] = [
  ...homes.map(([x, z, yaw]) => {
    const side = yaw === Math.PI / 2
    return { x, z, w: side ? 3.5 : 3.0, d: side ? 3.0 : 3.5 }
  }),
  ...cityBodies.filter(b => b.w > 1.2 && b.d > 1.2).map(({ x, z, w, d }) => ({ x, z, w, d })),
  ...landmarks.filter(b => b.w > 1.4 && b.d > 1.4).map(({ x, z, w, d }) => ({ x, z, w, d })),
]

// Outlines of the southern lagoon and the hidden lagoon inside Bosque Misterioso.
const outline = (pool: { x: number, z: number, w: number, d: number }, at: (x: number, z: number) => number) =>
  Array.from({ length: 48 }, (_, i): Point => {
    const a = i / 48 * Math.PI * 2, r = 1 / at(pool.x + pool.w * Math.cos(a), pool.z + pool.d * Math.sin(a))
    return { x: pool.x + pool.w * Math.cos(a) * r, z: pool.z + pool.d * Math.sin(a) * r }
  })
export const ponds = [outline(lagoon, lagoonAt), outline(mysticLagoon, mysticLagoonAt)]
