import type { Point } from '../core/contracts'
import { beyond, lagoon, lagoonAt, smooth, woodland } from './country'
import { fieldsNear } from './fields'
import { patches } from './growth'
import { natural } from './landform'

// The country as a map maker sees it.
const meadow = [171, 207, 143], forest = [112, 162, 116], rock = [196, 184, 156], beach = [232, 214, 164]
const crops = { wheat: [228, 194, 104], lavender: [174, 148, 200], vine: [142, 166, 84], sunflower: [238, 202, 76] }

export const land = {
  height: ({ x, z }: Point) => natural(x, z),
  tint({ x, z }: Point): [number, number, number] {
    const field = fieldsNear(x, z).find(f => Math.abs(x - f.x) < f.w && Math.abs(z - f.z) < f.d)
    if (field) return crops[field.crop] as [number, number, number]
    const far = beyond(x, z), wild = woodland(x, z)
    const trees = far * smooth((patches(x, z, 27, 1) - .5 + .3 * wild) / .2) * Math.min(1, .35 + wild) + (1 - far) * smooth((-40 - x) / 9)
    const bare = smooth((natural(x, z) - 52) / 30), sand = smooth((-24 - z) / 3)
    return [0, 1, 2].map(k => {
      const green = meadow[k]! + (forest[k]! - meadow[k]!) * trees, high = green + (rock[k]! - green) * bare * .8
      return high + (beach[k]! - high) * sand
    }) as [number, number, number]
  },
}

// Outline of the lagoon at the water's edge.
export const ponds = [Array.from({ length: 48 }, (_, i): Point => {
  const a = i / 48 * Math.PI * 2, r = 1 / lagoonAt(lagoon.x + lagoon.w * Math.cos(a), lagoon.z + lagoon.d * Math.sin(a))
  return { x: lagoon.x + lagoon.w * Math.cos(a) * r, z: lagoon.z + lagoon.d * Math.sin(a) * r }
})]
