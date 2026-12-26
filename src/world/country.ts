// The open country around the villa: one square kilometre of land south of the lake.
// Heights come from a hand-made table, one figure every hundred metres, smoothed into hills.
import { generator } from './growth'

export function smooth(t: number) {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}

// Everything a rider can reach, and the part of it that was built by hand around the villa.
export const bounds = { west: -480, east: 520, north: -29, south: 970 }
export const core = { west: -106, east: 136, north: -29, south: 134 }
// Middle of the map: the mountain ranges on the horizon stand around it.
export const centre = { x: 20, z: 470 }

const table = { west: -900, north: -100, step: 100 }
// Rows run from the lake to the southern hills, columns from west to east.
const heights = [
  [60, 60, 40, 24, 14, 6, 4, 4, 4, 2, 0, 0, 0, 0, 2, 8, 20, 40, 60],
  [80, 74, 58, 34, 20, 9, 8, 12, 18, 10, 3, 3, 4, 3, 2, 3, 14, 34, 60],
  [90, 84, 70, 50, 30, 15, 22, 40, 50, 28, 9, 8, 9, 7, 5, 7, 20, 44, 70],
  [96, 90, 76, 60, 36, 19, 30, 58, 60, 32, 16, 12, 12, 11, 9, 11, 26, 52, 78],
  [96, 92, 80, 64, 38, 23, 36, 66, 58, 30, 17, 13, 14, 14, 13, 14, 30, 58, 82],
  [98, 94, 84, 66, 42, 30, 48, 70, 54, 28, 16, 14, 17, 17, 15, 16, 32, 60, 84],
  [100, 96, 86, 70, 50, 40, 60, 70, 48, 27, 17, 16, 20, 19, 16, 18, 36, 62, 86],
  [102, 98, 88, 74, 58, 52, 66, 64, 42, 25, 17, 18, 24, 22, 18, 22, 40, 64, 88],
  [104, 100, 90, 76, 62, 58, 62, 52, 34, 22, 16, 20, 30, 30, 24, 28, 44, 68, 90],
  [106, 102, 90, 74, 58, 50, 46, 38, 26, 17, 13, 20, 34, 38, 32, 34, 50, 72, 92],
  [108, 104, 92, 76, 58, 46, 38, 30, 21, 14, 12, 20, 34, 42, 38, 38, 54, 76, 94],
  [110, 106, 96, 82, 66, 54, 46, 38, 30, 24, 24, 30, 42, 50, 48, 50, 64, 84, 98],
  [112, 110, 102, 92, 80, 70, 64, 58, 52, 50, 50, 54, 62, 68, 68, 70, 80, 94, 104],
  [114, 112, 106, 100, 92, 86, 82, 78, 76, 74, 74, 76, 80, 84, 86, 88, 92, 100, 106],
] as const
const columns = heights[0].length

// Cubic B-spline over the table: no creases, so roads and hillsides flow.
function plain(x: number, z: number) {
  const u = (x - table.west) / table.step, v = (z - table.north) / table.step
  const i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j
  let y = 0
  for (let b = -1; b <= 2; b++) {
    const row = heights[Math.max(0, Math.min(heights.length - 1, j + b))]!, wz = weight(b, t)
    for (let a = -1; a <= 2; a++) y += row[Math.max(0, Math.min(columns - 1, i + a))]! * weight(a, s) * wz
  }
  return y
}
function weight(k: number, t: number) {
  if (k === -1) return (1 - t) ** 3 / 6
  if (k === 0) return (3 * t ** 3 - 6 * t * t + 4) / 6
  if (k === 1) return (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6
  return t ** 3 / 6
}

// Lumps between -1 and 1, about `size` metres across, from a small table of fixed random numbers.
const side = 64, luck = generator(5), bumps = Float32Array.from({ length: side * side }, () => 2 * luck() - 1)
function lumps(x: number, z: number, size: number) {
  // Turned a little, so nothing lines up with the axes.
  const u = (x * .87 + z * .49) / size + 512, v = (z * .87 - x * .49) / size + 512, i = Math.floor(u), j = Math.floor(v)
  const soft = (t: number) => t * t * t * (t * (6 * t - 15) + 10), s = soft(u - i), t = soft(v - j)
  const at = (a: number, b: number) => bumps[((j + b) & side - 1) * side + ((i + a) & side - 1)]!
  return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t
}

// Ground made level for the districts: centre, half extents, height and width of the slope around.
export const terraces = [
  { x: 386, z: 14, w: 78, d: 30, level: 2.6, ease: 40 },
  { x: -282, z: 425, w: 18, d: 18, level: 50.4, ease: 26 },
  { x: 460, z: 468, w: 15, d: 14, level: 17.0, ease: 20 },
] as const

// Ground worn bare or paved for a purpose: centre, half extents and linear colour.
const paving = [.34, .31, .265], sand = [.5, .37, .2], gravel = [.45, .335, .185], tar = [.1, .116, .145]
export const floors = [
  { x: 388, z: -15.5, w: 64, d: 12.5, tint: paving, kind: 'paving' }, { x: 420, z: 20, w: 15, d: 13, tint: paving, kind: 'paving' }, { x: 356, z: 20, w: 12, d: 11, tint: paving, kind: 'paving' },
  { x: 386, z: 19, w: 6.9, d: 19, tint: paving, kind: 'paving' },
  { x: 212, z: -20, w: 48, d: 9, tint: [.62, .49, .27], kind: 'sand' }, { x: 259, z: 275, w: 24, d: 18, tint: sand, kind: 'sand' }, { x: 478, z: 348, w: 5.5, d: 52, tint: tar, kind: 'asphalt' }, { x: 491, z: 340, w: 9, d: 9, tint: tar, kind: 'asphalt' },
  { x: 100, z: 908, w: 16.8, d: 16.8, tint: gravel, kind: 'gravel' }, { x: 382, z: 250, w: 21, d: 15, tint: gravel, kind: 'gravel' },
  // Ground tints for the 7 new themed regions (red canyon, volcanic springs, botanical courtyard, coastal cape, railway yard).
  { x: -285, z: 425, w: 24, d: 20, tint: [.58, .25, .14], kind: 'sand' },
  { x: -185, z: 865, w: 24, d: 20, tint: [.19, .2, .22], kind: 'gravel' },
  { x: 458, z: 468, w: 18, d: 16, tint: [.36, .34, .29], kind: 'paving' },
  { x: -340, z: -20, w: 22, d: 9, tint: [.62, .49, .27], kind: 'sand' },
  { x: 285, z: 902, w: 24, d: 10, tint: gravel, kind: 'gravel' },
] as const
// How much of a floor there is at a spot, 0..1, with a ragged edge.
export function floorAt(x: number, z: number) {
  for (const o of floors) {
    const soft = Math.min(4, o.w, o.d), u = Math.abs(x - o.x) - o.w + soft, v = Math.abs(z - o.z) - o.d + soft
    if (u > soft + 2 || v > soft + 2) continue
    // Rounded corners and edges worn by feet and wheels.
    const out = Math.hypot(Math.max(0, u), Math.max(0, v)) + Math.min(0, Math.max(u, v)) - soft + (o.tint === tar ? 0 : .7 * lumps(x, z, 3))
    if (out < 1.2) return { tint: o.tint, kind: o.kind, amount: smooth((1.2 - out) / 1.6) }
  }
}

// A round-shored lagoon in the south, kept a little above the water table by its own banks.
export const lagoon = { x: 10, z: 840, w: 46, d: 30, level: 12.4 }
// 0 in the middle, 1 on the shoreline, more outside.
export const lagoonAt = (x: number, z: number) => {
  const u = (x - lagoon.x) / lagoon.w, v = (z - lagoon.z) / lagoon.d, a = Math.atan2(v, u)
  return Math.hypot(u, v) / (1 + .09 * Math.sin(3 * a + 1) + .06 * Math.sin(5 * a))
}

// Hidden emerald lagoon nestled deep inside Bosque Misterioso in the western woods.
export const mysticLagoon = { x: -180, z: 280, w: 34, d: 26, level: 48 }
export const mysticLagoonAt = (x: number, z: number) => {
  const u = (x - mysticLagoon.x) / mysticLagoon.w, v = (z - mysticLagoon.z) / mysticLagoon.d, a = Math.atan2(v, u)
  return Math.hypot(u, v) / (1 + .12 * Math.sin(3 * a + 2) + .08 * Math.cos(5 * a))
}
export const mysticWood = (x: number, z: number) =>
  smooth((135 - Math.hypot(x - mysticLagoon.x, z - mysticLagoon.z)) / 45)

// Desert oasis pool in the heart of Pueblo del Cañón (shallow and wadeable).
export const canyonOasis = { x: -276, z: 425, w: 3.8, d: 3.4, level: 50.36 }
export const canyonOasisAt = (x: number, z: number) =>
  Math.hypot((x - canyonOasis.x) / canyonOasis.w, (z - canyonOasis.z) / canyonOasis.d)

// Garden water features and rideable arched bridges in Molinos y Tulipanes and Jardín Botánico.
export const tulipCanal = { x: 202, z: 825, halfW: 1.6, halfL: 9.2, level: 22.52 }
export const botanicPond = { x: 459, z: 468, w: 4.5, d: 4.1, level: 17.02 }
export const gardenBridges = [
  { x: 202, z: 825, halfX: 2.7, halfZ: 1.25, ramp: 1.4, base: 22.70, arch: .52 },
  { x: 459, z: 468, halfX: 5.3, halfZ: .98, ramp: .6, base: 17.06, arch: .85 },
] as const
export function gardenBridgeHeight(x: number, z: number, ground: number) {
  for (const b of gardenBridges) {
    if (Math.abs(z - b.z) > b.halfZ) continue
    const dx = Math.abs(x - b.x)
    if (dx > b.halfX + b.ramp) continue
    if (dx <= b.halfX) {
      const t = (x - b.x + b.halfX) / (2 * b.halfX)
      return Math.max(ground, b.base + b.arch * Math.sin(t * Math.PI))
    }
    const u = smooth(1 - (dx - b.halfX) / b.ramp)
    return Math.max(ground, ground + (b.base - ground) * u)
  }
}

// The highest mountain in the game: a steep snow-capped alpine massif in the far southwest.
export const eaglePeak = { x: -335, z: 785, top: 145 }

export function open(x: number, z: number) {
  let y = plain(x, z)
  const high = smooth((y - 24) / 30)
  // Low swells in the valley, crags and gullies in the sierra.
  y += (2.4 + 1.6 * high) * lumps(x, z, 47) + .8 * lumps(z, x, 17) + high * 6 * lumps(x + 400, z, 83)
  for (const o of terraces) {
    const out = Math.hypot(Math.max(0, Math.abs(x - o.x) - o.w), Math.max(0, Math.abs(z - o.z) - o.d))
    if (out < o.ease) y += (o.level + .012 * (z - o.z) - y) * smooth(1 - out / o.ease)
  }
  if (Math.abs(x - lagoon.x) < 110 && Math.abs(z - lagoon.z) < 80) {
    const out = lagoonAt(x, z), shore = lagoon.level - .36 + .36 * smooth(out) ** 2 + 1.1 * smooth((out - .9) / .4)
    y = out < 1.3 ? shore : Math.max(lagoon.level + .5, shore + (y - shore) * smooth((out - 1.3) / .9))
  }
  if (Math.abs(x - mysticLagoon.x) < 96 && Math.abs(z - mysticLagoon.z) < 82) {
    const out = mysticLagoonAt(x, z)
    // Deep forest lagoon (~3.2 m deep in the middle) with a narrow wadeable rim.
    const shore = mysticLagoon.level - 3.2 * smooth(1 - out) ** 1.45 + 1.2 * smooth((out - .96) / .42)
    y = out < 1.35 ? shore : Math.max(mysticLagoon.level + .5, shore + (y - shore) * smooth((out - 1.35) / 1.0))
  }
  if (Math.abs(x - canyonOasis.x) < 9 && Math.abs(z - canyonOasis.z) < 9) {
    const out = canyonOasisAt(x, z)
    if (out < 1.35) y = canyonOasis.level - .3 * smooth(1 - out) ** 1.3 + .08 * smooth((out - .92) / .35)
  }
  if (Math.abs(x - botanicPond.x) < 7 && Math.abs(z - botanicPond.z) < 7) {
    const out = Math.hypot((x - botanicPond.x) / botanicPond.w, (z - botanicPond.z) / botanicPond.d)
    if (out < 1.15) y = Math.min(y, botanicPond.level - .24 * smooth(1 - out) ** 1.2)
  }
  const peakDist = Math.hypot((x - eaglePeak.x) * 1.04, (z - eaglePeak.z) * .96)
  if (peakDist < 185) {
    const ridge = 1 + .11 * Math.sin(Math.atan2(z - eaglePeak.z, x - eaglePeak.x) * 3 + .8)
    const lift = smooth(1 - peakDist / (172 * ridge))
    const risen = y + Math.pow(lift, 1.32) * (eaglePeak.top - y)
    const crown = smooth((15 - peakDist) / 7)
    y = risen + (eaglePeak.top - risen) * crown
  }
  // Down to the beach, and out of sight behind the first range of mountains.
  y = .12 + (y - .12) * smooth((z + 29) / 46)
  const away = Math.hypot(x - centre.x, z - centre.z)
  return away > 840 ? y + (-6 - y) * smooth((away - 840) / 150) : y
}

// 0 around the villa, 1 in the open country, blending in between.
export const beyond = (x: number, z: number) =>
  smooth(Math.hypot(Math.max(0, -113 - x, x - 140), Math.max(0, z - 137)) / 62)

// How much of the land is forest: thick in the western sierra, groves and hedges in the valley.
export function woodland(x: number, z: number) {
  const west = smooth((-70 - x) / 110), rim = Math.max(smooth((x - 455) / 60), smooth((z - 880) / 70))
  return Math.max(.16, west, .8 * rim)
}
