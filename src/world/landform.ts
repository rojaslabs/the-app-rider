import { beyond, core, open, smooth } from './country'
import { ringAt, ringLength } from './ringline'
import { beachSlope, inland as islandDistance, island } from '../data/island'

export { smooth } from './country'

// Natural ground before any road is cut into it. The town block keeps its hand-made hills; beyond it
// the land rises into rolling country, a lookout hill, a lighthouse headland and then the open valley.

// Longitudinal section through the bakery hill, from the beach to the southern ridge.
const section = [
  [-29, .12], [-18, .72], [-11, .50], [13, 3.62],
  [33, 1.44], [55, 4.1], [68, 3.2], [135, 11],
] as const

const mound = (x: number, z: number, cx: number, cz: number, radius: number, rise: number) =>
  rise * smooth(1 - Math.hypot(x - cx, z - cz) / radius)

export const lookout = { x: -72, z: 85 }, headland = { x: 118, z: -17 }

const yards = [[62, 121, 9.5, 7.5, 9.2], [124, 62, 6, 8, 4.4]] as const

// How the bottom of the lake falls away from the beach, in metres per metre.
const bottom = (x: number) => .18 * (1 + .17 * Math.sin(x * .24) + .08 * Math.sin(x * .69))
// Where the water reaches `depth` metres, off the beach at `x`.
export const offshore = (x: number, depth: number) => -29 - (.12 + .4 + depth) / bottom(x)
function country(x: number, z: number) {
  if (z < -100) return Math.max(-5, Math.min(island.level, -.4 + islandDistance(x, z) * beachSlope(Math.atan2(z - island.z, x - island.x))))
  if (z < -29) return .12 + (z + 29) * bottom(x)
  let y = section[0][1] as number
  for (let i = 1; i < section.length; i++) {
    const [start, low] = section[i - 1]!
    const [end, high] = section[i]!
    y = low + (high - low) * smooth((z - start) / (end - start))
    if (z <= end) break
  }
  const shore = smooth((z + 29) / 18)
  const east = smooth((x - 2) / 24)
  const meadow = Math.sin((x - 20) / 11) * .85
  const west = smooth((-x - 2) / 30)
  y += shore * (east * meadow + west * 1.55)
  // Distance outside the town block.
  const away = Math.max(-30 - x, x - 74, z - 68, 0)
  if (!away) return y
  const inland = smooth((z + 29) / 34)
  const rolling = 1.5 * Math.sin(x / 15 + z / 34) * Math.cos(z / 19 - x / 41) + .5 * Math.sin(x / 6.3) * Math.sin(z / 7.1)
  y += inland * smooth(away / 26) * rolling
  y += inland * 16 * smooth((Math.abs(x - 22) - 88) / 90)
  y += mound(x, z, headland.x, headland.z, 19, 4.2) * smooth((z + 29) / 9)
  return y
}

// The south-western stretch of the ring is a corniche: rock walls above it, a drop towards the
// town below. For some spots of the road: its level, the wall height and where a second wall starts.
const corniche = ([
  [-52, -28, 1.6, 0, 40, 0], [-64, -4, 4.6, 0, 42, 1], [-65, 8, 6, 2, 42, 1], [-62, 33, 9.6, 8, 42, 1], [-61, 64, 14.2, 12, 42, 1],
  [-46, 92, 18.4, 14, 36, 1], [-20, 107, 20, 15, 26, 1], [12, 113, 17, 12, 24, 1], [32, 113, 13, 4, 14, 1], [45, 111, 11, 0, 14, 1],
  [78, 104, 7.4, 0, 14, .6], [100, 88, 5, 0, 14, 0],
] as const).map(([x, z, ...rest]) => {
  const { s } = ringAt(x, z)
  // Count from the northern bridgehead, so the numbers grow along the whole climb.
  return [s > ringLength * .5 ? s : s + ringLength, ...rest] as const
}).sort((a, b) => a[0] - b[0])
export const waterfalls = [ringAt(-59.5, 73).s, ringAt(-4, 111).s] as const
export const summit = 28.5

function profile(s: number) {
  if (s < corniche[0]![0]) s += ringLength
  const last = corniche[corniche.length - 1]!
  if (s <= corniche[0]![0] || s >= last[0]) return
  const i = corniche.findIndex(c => c[0] >= s), a = corniche[i - 1]!, b = corniche[i]!
  const t = (s - a[0]) / (b[0] - a[0]), mix = (k: 1 | 2 | 3 | 4) => a[k] + (b[k] - a[k]) * t
  return { bed: mix(1), wall: mix(2), bench: mix(3), share: smooth(mix(4)) }
}
// 1 where the ring runs between rock walls, 0 in open country.
export const cliffs = (s: number) => smooth(((profile(s)?.wall ?? 0) - 1) / 6)
const recess = (s: number) => waterfalls.reduce((sum, fall) => sum + 4.6 * smooth(1.35 - Math.abs(s - fall) / 6.5), 0)
// Metres from the asphalt to the foot of the wall.
export const wallFoot = (s: number) => 3 + .55 * Math.sin(s * .31) + .45 * Math.sin(s * .83 + 1) + recess(s)

function mountain(x: number, z: number, land: number) {
  const { s, out, outer } = ringAt(x, z), here = profile(s)
  if (!here) return land
  const { bed, wall, bench, share } = here, rock = cliffs(s)
  if (!outer || out <= 0) {
    // A masonry-high drop next to the parapet, then a slope down to the valley.
    const fall = .62 * rock * smooth((out - 1.9) / 2.8) + (1 - .62 * rock) * smooth((out - 2) / 34)
    return land + (bed - land) * share * (1 - fall)
  }
  const near = 1 - smooth((out - 2) / 45) * (1 - rock)
  const foot = wallFoot(s), lumps = Math.sin(x * .19 + z * .07) * Math.sin(z * .16 - x * .05)
  let rise = wall * (.8 + .24 * Math.sin(s * .092 + 1.2) + .1 * Math.sin(s * .29)) * smooth((out - foot) / 3.1) * (1 + .13 * lumps)
  const back = bench + 3 * Math.sin(s * .13) + 1.5 * Math.sin(s * .37), top = out - back
  rise += rock * (.09 * Math.max(0, out - foot) + (13 + 3.5 * lumps) * smooth(top / 4)
    + 26 * smooth(top / 75) * (1 + .3 * lumps) * (1 - .7 * smooth((out - 150) / 120)))
  return land + ((bed - land) * near + rise) * share
}

export function natural(x: number, z: number) {
  const out = z < core.north ? 0 : beyond(x, z)
  if (out >= 1) return open(x, z)
  const y = home(x, z)
  return out ? y + (open(x, z) - y) * out : y
}

// The hand-made land of the villa, the ring road and its mountain.
function home(x: number, z: number) {
  let y = country(x, z)
  if (z < -29) return y
  y = mountain(x, z, y)
  // Level ground for the service station and the farmyard.
  // The same for the lookout, on the rim of the lower wall.
  y += (summit - y) * smooth(1.7 - Math.hypot(x - lookout.x, z - lookout.z) / 7) * smooth((ringAt(x, z).out - 5) / 3)
  for (const [cx, cz, w, d, level] of yards) {
    const out = Math.hypot(Math.max(0, Math.abs(x - cx) - w), Math.max(0, Math.abs(z - cz) - d))
    if (out < 9) y += (level - y) * smooth(1 - out / 9)
  }
  return y
}
