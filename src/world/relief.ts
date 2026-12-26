import type { Point } from '../core/contracts'
import { gardenBridgeHeight } from './country'
import { cornerAt } from './junctions'
import { cliffs, natural, smooth } from './landform'
import { beds, bedsNear, pools } from './pools'
import { ringAt } from './ringline'
import { causeway, onBridge, railOffset, ring, roadAt, roadLevel, roadsNear, routes, townRoad } from './roads'

const sunk = .14, shoulder = .9

// Ground grid. Under the outer roads it sits a little lower, and the verges ease into the land.
function cut(x: number, z: number) {
  const land = natural(x, z)
  if (z < -29 || townRoad({ x, z }) < 5) return land
  // Under the asphalt the ground follows the surface itself, so it never shows through at a junction.
  const above = roadAt({ x, z }, 0)
  if (above && !above.past && above.own >= 1) return roadLevel(above, { x, z }) - sunk
  const corner = cornerAt({ x, z })
  if (corner && corner.rim < .6) return corner.level - sunk * corner.own
  // Blend the cuttings of all nearby roads.
  let sum = 0, weight = 0
  for (const hit of roadsNear({ x, z })) {
    // Side roads end under the ring: they must not cut into the wall across it.
    if (hit.past && !(hit.route.deadEnd && hit.s)) continue
    const out = hit.distance - hit.route.width / 2
    // Banks get narrower towards the water, so the beach runs on without a step.
    const reach = Math.min(1.5 + .9 * (z + 29), hit.route.name === 'ring' ? 20 - 17.4 * cliffs(hit.s) : hit.route.name === 'lookout' || hit.route.name === 'eagle' ? 7 : hit.route.surface === 'street' ? 20 : 15)
    const pull = 1 - smooth((out - (reach < 5 ? 1 : 2)) / reach)
    if (!pull) continue
    const share = pull / (1.0001 - pull)
    sum += share * pull * (roadLevel(hit, { x, z }) - sunk * hit.own - land)
    weight += share
  }
  return weight ? land + sum / weight : land
}

// Pools are dug level with the lowest stretch of road beside them, so none stands above its rim.
export const basins = pools.map(o => ({
  ...o, level: Math.min(...ring.points.filter(p => Math.hypot(p.x - o.x, p.z - o.z) < 9.7).map(p => p.y)) - .38,
}))

export const lakeLevel = -.4
const depth = .26
// Water level along every bed: it follows the land down and never climbs. Where the land rises
// again, the bed cuts into it.
export const levels: readonly (readonly number[])[] = beds.reduce<number[][]>((done, { line, from, sunk }, k) => {
  let level = Infinity
  const cap = (s: number) => {
    const i = sunk.findIndex(([at]) => at >= s)
    if (i < 1) return Infinity
    const [a, high] = sunk[i - 1]!, [b, low] = sunk[i]!
    return high + (low - high) * (s - a) / (b - a)
  }
  const profile = line.map((p, i) => {
    if (p.s < from) return NaN
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(line.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z)
    // In the valley both banks have to stand above the water too.
    const wide = p.half + (k < 2 ? 0 : 1.1)
    const across = [-1, 0, 1].map(u => cut(p.x - (b.z - a.z) / l * u * wide, p.z + (b.x - a.x) / l * u * wide))
    level = Math.max(lakeLevel, Math.min(level - .012 * (p.s - (i ? a.s : p.s)), Math.min(...across) - (k < 2 ? .1 : .18), cap(p.s)))
    return level
  })
  if (k === beds.length - 1) {
    // The second brook ends in the first, at its level.
    const end = line[line.length - 1]!, main = beds[k - 1]!.line
    const at = main.reduce((best, p, i) => Math.hypot(p.x - end.x, p.z - end.z) < Math.hypot(main[best]!.x - end.x, main[best]!.z - end.z) ? i : best, 0)
    const meet = done[k - 1]![at]!
    line.forEach((p, i) => { profile[i] = Math.max(profile[i]!, meet) + (meet - Math.max(profile[i]!, meet)) * smooth(1 - (end.s - p.s) / 9) })
  }
  return [...done, profile]
}, [])
const levelAt = (bed: number, piece: number, t: number) => {
  const a = levels[bed]![piece - 1]!, b = levels[bed]![piece]!
  return Number.isNaN(a) ? b : a + (b - a) * t
}

// Trails go down to the water and up again on the other side.
const wades = (p: Point) => roadsAt(p, 'lookout')
function roadsAt(p: Point, name: string) {
  for (const hit of roadsNear(p)) if (hit.route.name === name) return hit.distance - hit.route.width / 2
  return Infinity
}
function carve(x: number, z: number) {
  let y = cut(x, z)
  for (const { bed, piece, t, distance, half } of bedsNear({ x, z })) {
    const level = levelAt(bed, piece, t), gentle = bed < 2 ? 1 - smooth((wades({ x, z }) - 1) / 4) : 0
    const bank = level - depth + (.55 - .39 * gentle) * Math.max(0, distance - half)
    // Rounded where the bank meets the meadow.
    const h = Math.max(0, .7 - Math.abs(y - bank)) / .7, dug = Math.min(y, bank) - h * h * .7 / 4
    if (bed < 2) { y = dug; continue }
    // Never undermine the wall that holds the ring road.
    const { out, outer } = ringAt(x, z)
    if (!outer) y += (dug - y) * smooth((out - 3.9) / 1.3)
  }
  for (const o of basins) {
    const inside = smooth((o.r + 1.3 - Math.hypot(x - o.x, z - o.z)) / 1.7)
    if (inside) y += (o.level - depth - y) * inside
  }
  return y
}

// 1 on the stony bed of a brook, fading out on its banks.
export const pebbles = (p: Point) => bedsNear(p).reduce((most, { distance, half, s, bed }) =>
  s < beds[bed]!.from ? most : Math.max(most, 1 - smooth((distance - half - .2) / 1.3)), 0)

// The avenue into town crosses the brook on a stone bridge.
export const span = (() => {
  const avenue = routes.find(r => r.name === 'west')!, bed = 2, { line } = beds[bed]!
  let best = { gap: Infinity, s: 0, x: 0, z: 0, level: 0 }
  for (const p of avenue.points) line.forEach((q, i) => {
    const gap = Math.hypot(p.x - q.x, p.z - q.z)
    if (gap < best.gap) best = { gap, s: p.s, x: (p.x + q.x) / 2, z: p.z, level: levels[bed]![i]! }
  })
  return { ...best, route: avenue, reach: 7.6 }
})()
export const overpass = ({ x, z }: Point) => Math.abs(x - span.x) < span.reach && Math.abs(z - span.z) < span.route.width / 2 + 2.2

// Whole metres are asked for over and over, by the mesh, the wheels and the scenery. They are kept in
// squares of 64 m, made the first time anybody looks there.
const side = 64, west = -1024, north = -1024, across = 40
const known: (Float64Array | undefined)[] = []
export function vertexHeight(x: number, z: number) {
  const i = x - west, j = z - north
  if (i < 0 || j < 0 || i >= across * side || j >= across * side || !Number.isInteger(i) || !Number.isInteger(j)) return carve(x, z)
  const square = (j >> 6) * across + (i >> 6), at = (j & 63) * side + (i & 63)
  const heights = known[square] ??= new Float64Array(side * side).fill(NaN)
  if (Number.isNaN(heights[at]!)) heights[at] = carve(x, z)
  return heights[at]!
}

// Match the two triangles of each metre square, including their shared diagonal.
export function groundHeight({ x, z }: Point) {
  const i = Math.floor(x), j = Math.floor(z)
  const u = x - i, v = z - j
  const b = vertexHeight(i + 1, j), c = vertexHeight(i, j + 1)
  return u + v <= 1
    ? vertexHeight(i, j) * (1 - u - v) + b * u + c * v
    : vertexHeight(i + 1, j + 1) * (u + v - 1) + b * (1 - v) + c * (1 - u)
}

// What wheels stand on: roads and bridge decks above the ground, with a short bevelled edge.
export function height(p: Point) {
  const deck = onBridge(p.z) || overpass(p)
  // A wheel turned against the railing still rests on the deck.
  const hit = townRoad(p) < 5 ? undefined : roadAt(p, deck ? 2 : shoulder)
  // Rounded corners of a junction, between two roads.
  const corner = deck || townRoad(p) < 5 || (hit && hit.distance <= hit.route.width / 2) ? undefined : cornerAt(p)
  if (corner) return corner.rim <= 0 ? corner.level : corner.level + (groundHeight(p) - corner.level) * Math.min(1, corner.rim / shoulder)
  if (!hit) {
    const g = groundHeight(p)
    return gardenBridgeHeight(p.x, p.z, g) ?? g
  }
  // On the beach a wheel beside the ramp rests on sand, below the deck.
  if (hit.route === causeway && p.z < -100 && hit.distance > railOffset) return groundHeight(p)
  const out = hit.distance - hit.route.width / 2
  let level = roadLevel(hit, p)
  if (hit.route.name === 'lookout') for (const { bed, piece, t, distance, half } of bedsNear(p))
    level = Math.min(level, levelAt(bed, piece, t) - .11 + .2 * Math.max(0, distance - half))
  return out <= 0 || deck ? level : level + (groundHeight(p) - level) * out / shoulder
}

// Ground too steep to ride or walk on, measured over the width of a bicycle.
export function tooSteep(p: Point) {
  const reach = .8, limit = 1.05 * 2 * reach
  const dx = groundHeight({ x: p.x + reach, z: p.z }) - groundHeight({ x: p.x - reach, z: p.z })
  const dz = groundHeight({ x: p.x, z: p.z + reach }) - groundHeight({ x: p.x, z: p.z - reach })
  if (dx * dx + dz * dz < limit * limit || p.z < -29 || townRoad(p) < 5 || roadAt(p, 0)) return
  const l = Math.hypot(dx, dz)
  return { x: dx / l, z: dz / l }
}

export const curbHeight = .14
// Lowered kerbs where the zebra crossings meet the pavement: centre and street direction.
export const crossings = [[0, 1, true], [0, -12, true], [44, 14, true], [20, -24, false], [20, 40, false]] as const

// Raised pavement on both sides of the street loop, 5 to 6.9 m from its centre line.
export function curb({ x, z }: Point) {
  if (z < -29) return 0
  const road = townRoad({ x, z })
  if (road <= 5 || road >= 6.92) return 0
  // Avenues and paths leave the loop through gaps in the pavement.
  // The path along the beach takes over at this corner.
  if (x > 44 && z < -23.5) return 0
  if (roadAt({ x, z }, .35) || (cornerAt({ x, z })?.rim ?? 1) < .12) return 0
  // The gravel trail cuts through at ground level.
  if (x >= 0 && x <= 24 && z <= 6 && z >= -24 && Math.abs(5 * x + 4 * z - 24) / Math.sqrt(41) < 2.5) return 0
  const edge = Math.min(1, (road - 5) / .1, (6.92 - road) / .1)
  const lowered = crossings.some(([cx, cz, vertical]) =>
    Math.abs(vertical ? z - cz : x - cx) < 1.7 && Math.abs(vertical ? x - cx : z - cz) < 7)
  return curbHeight * edge * (lowered ? .25 : 1)
}
