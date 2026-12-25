import type { Point } from '../core/contracts'
import { beyond, lagoon, lagoonAt, mysticLagoon, mysticLagoonAt, mysticWood, smooth, woodland } from './country'
import { fieldsNear } from './fields'
import { patches } from './growth'
import { natural } from './landform'

// The country as a map maker sees it.
const meadow = [171, 207, 143], forest = [112, 162, 116], deepForest = [68, 124, 96], rock = [196, 184, 156], snow = [238, 244, 250], beach = [232, 214, 164]
const crops = { wheat: [228, 194, 104], lavender: [174, 148, 200], vine: [142, 166, 84], sunflower: [238, 202, 76] }

export const land = {
  height: ({ x, z }: Point) => natural(x, z),
  tint({ x, z }: Point): [number, number, number] {
    const field = fieldsNear(x, z).find(f => Math.abs(x - f.x) < f.w && Math.abs(z - f.z) < f.d)
    if (field) return crops[field.crop] as [number, number, number]
    const far = beyond(x, z), wild = woodland(x, z), mystic = mysticWood(x, z)
    const trees = Math.max(far * smooth((patches(x, z, 27, 1) - .5 + .3 * wild) / .2) * Math.min(1, .35 + wild) + (1 - far) * smooth((-40 - x) / 9), mystic)
    const alt = natural(x, z), bare = smooth((alt - 52) / 30) * (1 - mystic), cap = smooth((alt - 104) / 22), sand = smooth((-24 - z) / 3)
    return [0, 1, 2].map(k => {
      const green = meadow[k]! + (forest[k]! - meadow[k]!) * trees, shade = green + (deepForest[k]! - green) * mystic
      const high = shade + (rock[k]! - shade) * bare * .8, peak = high + (snow[k]! - high) * cap
      return peak + (beach[k]! - peak) * sand
    }) as [number, number, number]
  },
}

// Outlines of the southern lagoon and the hidden lagoon inside Bosque Misterioso.
const outline = (pool: { x: number, z: number, w: number, d: number }, at: (x: number, z: number) => number) =>
  Array.from({ length: 48 }, (_, i): Point => {
    const a = i / 48 * Math.PI * 2, r = 1 / at(pool.x + pool.w * Math.cos(a), pool.z + pool.d * Math.sin(a))
    return { x: pool.x + pool.w * Math.cos(a) * r, z: pool.z + pool.d * Math.sin(a) * r }
  })
export const ponds = [outline(lagoon, lagoonAt), outline(mysticLagoon, mysticLagoonAt)]
