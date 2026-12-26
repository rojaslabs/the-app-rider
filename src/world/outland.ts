import type { wayNames } from '../data/signs'
import { fields } from './fields'
import { core } from './country'
import { lookout, natural } from './landform'
import { generator, patches, thicket } from './growth'
import { nearWater } from './pools'
import { groundHeight, tooSteep } from './relief'
import { clearGround } from './junctions'
import { at as closest, highways, ring, routes, type RoadPoint, type Route } from './roads'

// Everything standing beyond the town block, up to the ring road and a little further. Placement only: the drawing lives in outskirts.ts.
export const lighthouse = { x: 119, z: -18.5 }
export const cottage = { x: 126, z: -12 }
export const barn = { x: 124, z: 63 }, silo = { x: 129.5, z: 57 }
export const mill = { x: 70.5, z: 92 }
export const station = { x: 62, z: 125 } // shop; the canopy stands in front, towards the road
export const camp = { x: -46.5, z: 5 }
export const tents = [[-50, 8, .5, '#e08a32'], [-44.5, 11, -.7, '#2f8f8a'], [-51.5, 1.5, 1.4, '#c9493b']] as const
export const turbines = [[133, 88, 25], [131, 108, 28], [118, 126, 26]] as const
export const shelters = [[-16, 38.6], [52.2, 60]] as const
// Tables stand on the most level spot around the place somebody picked for them.
function level(x: number, z: number, reach = 9): [number, number] {
  let best: [number, number] = [x, z], least = Infinity
  for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) {
    const p = { x: x + a, z: z + b }, away = Math.hypot(a, b)
    if (away > reach || !clearGround(p, 2) || nearWater(p, 1.5)) continue
    const y = groundHeight(p), rise = Math.max(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([u, v]) => Math.abs(groundHeight({ x: p.x + u!, z: p.z + v! }) - y)))
    if (rise + .006 * away < least) { least = rise + .006 * away; best = [p.x, p.z] }
  }
  return best
}
export const picnic = ([[-79, 90], [-84.5, 77], [113, -22], [38, 99], [-41, 46]] as const).map(([x, z]) => level(x, z))
export const bales = [[118, 44], [124, 30], [126, 41], [120, 33], [116.5, 35], [14, 90], [24, 82], [30, 91]] as const

// Natural rock arch over the ring road, on the way up to the pines.
const nearest = (x: number, z: number) =>
  closest(ring, x, z)
function across(p: RoadPoint, side: number) {
  const i = ring.points.indexOf(p), a = ring.points[i - 1]!, b = ring.points[i + 1]!
  const l = Math.hypot(b.x - a.x, b.z - a.z)
  return { x: p.x - (b.z - a.z) / l * side, z: p.z + (b.x - a.x) / l * side }
}
const under = nearest(-36, 98)
export const arch = { ...under, feet: [across(under, -8), across(under, 8)] as const }

// Spot beside a road: `out` metres from its edge, on the right of the direction of travel.
function beside(route: Route, near: { x: number, z: number }, before: number, out: number, forward = true) {
  const points = route.points, n = points.length - 1
  const start = points.indexOf(closest(route, near.x, near.z))
  const way = forward ? 1 : -1
  const at = (i: number) => route.closed ? points[(i % n + n) % n]! : points[Math.max(0, Math.min(n, i))]!
  const i = start - way * Math.round(before / 3), p = at(i), next = at(i + way), last = at(i - way)
  const l = Math.hypot(next.x - last.x, next.z - last.z), ux = (next.x - last.x) / l, uz = (next.z - last.z) / l
  const side = route.width / 2 + out
  // Signs face whoever is coming.
  return { x: p.x - uz * side, z: p.z + ux * side, yaw: Math.atan2(-ux, -uz), route }
}
const [circuit, valley, plain] = highways as [Route, Route, Route]
export const signs = [
  { text: 'west', ...beside(ring, { x: -62, z: 33 }, 17, 1.3) },
  { text: 'westBack', ...beside(ring, { x: -62, z: 33 }, 17, 1.3, false) },
  { text: 'forest', ...beside(ring, { x: -64, z: -2 }, 13, 1.3) },
  { text: 'coast', ...beside(ring, { x: 97, z: -28 }, -4, 1.3) },
  { text: 'east', ...beside(ring, { x: 107, z: 33 }, 17, 1.3) },
  { text: 'eastBack', ...beside(ring, { x: 107, z: 33 }, 17, 1.3, false) },
  { text: 'south', ...beside(ring, { x: 45, z: 111 }, 17, 1.3) },
  { text: 'southBack', ...beside(ring, { x: 45, z: 111 }, 17, 1.3, false) },
  { text: 'lookout', ...beside(ring, { x: -65, z: 3 }, 22, 1.3) },
  { text: 'park', ...beside(routes[3]!, { x: 45.4, z: 74 }, 10, 1.2) },
  { text: 'coastGate', ...beside(ring, { x: 110, z: 11 }, 17, 1.3) },
  { text: 'coastGateBack', ...beside(ring, { x: 110, z: 11 }, 17, 1.3, false) },
  { text: 'lakeGate', ...beside(ring, { x: -60.5, z: -13 }, 17, 1.3) },
  { text: 'lakeGateBack', ...beside(ring, { x: -60.5, z: -13 }, 17, 1.3, false) },
  { text: 'fork', ...beside(valley, { x: 90, z: 300 }, 18, 1.3) },
  { text: 'forkBack', ...beside(valley, { x: 90, z: 300 }, 18, 1.3, false) },
  { text: 'plain', ...beside(circuit, { x: 424, z: 326 }, 18, 1.3) },
  { text: 'plainBack', ...beside(circuit, { x: 424, z: 326 }, 18, 1.3, false) },
  { text: 'plainEnd', ...beside(plain, { x: 424, z: 326 }, 24, 1.3) },
  { text: 'plaza', ...beside(circuit, { x: 70, z: 774 }, 18, 1.3) },
  { text: 'plazaBack', ...beside(circuit, { x: 70, z: 774 }, 18, 1.3, false) },
  { text: 'valleyEnd', ...beside(valley, { x: 70, z: 774 }, 24, 1.3) },
  { text: 'saddle', ...beside(circuit, { x: -150, z: 664 }, 18, 1.3) },
  { text: 'orchard', ...beside(valley, { x: 56, z: 470 }, 16, 1.3) },
  { text: 'pines', ...beside(circuit, { x: -376, z: 204 }, 18, 1.3) },
  { text: 'vines', ...beside(plain, { x: 226, z: 298 }, 16, 1.3) },
] as const
// Signs to a single place: which side it lies on follows from where the road is heading.
const way = (text: keyof typeof wayNames, route: Route, at: { x: number, z: number }, to: { x: number, z: number }, forward = true) => {
  const post = beside(route, at, 15, 1.2, forward), ux = -Math.sin(post.yaw), uz = -Math.cos(post.yaw)
  return { ...post, text, right: (to.z - post.z) * ux - (to.x - post.x) * uz > 0 }
}
export const ways = ([
  ['fair', plain, 254, 308, 254, 278], ['observatory', circuit, -300, 577, -263, 543], ['mine', circuit, -326, 548, -362, 588], ['descent', circuit, -230, 672, -238, 706],
  ['airfield', circuit, 432, 352, 478, 348], ['cinema', circuit, 421, 262, 382, 250], ['breeze', circuit, 404, 584, 446, 572], ['bandstand', valley, 90, 334, 44, 334],
  ['giant', circuit, -377, 336, -334, 334], ['beach', circuit, 212, 33, 212, -18], ['balloons', circuit, 408, 474, 380, 474], ['port', circuit, 323, 49, 324, 24], ['port', circuit, 447, 84, 450, 22],
] as const).flatMap(([text, route, x, z, tx, tz]) => [true, false].map(forward => way(text, route, { x, z }, { x: tx, z: tz }, forward)))
export const gates = [{ x: -21.5, z: 33.05 }, { x: 74, z: 32.8 }] as const
// Lamps every fifty metres or so, on alternate sides, off the bridge and away from junctions.
export const roadLamps: { x: number, z: number, yaw: number }[] = []
for (let i = 0, k = 0; i < ring.points.length - 1; i += 15, k++) {
  const p = ring.points[i]!, spot = beside(ring, p, 0, 1, k % 2 === 0)
  if (p.z > -25 && clearGround(spot, .9)) roadLamps.push(spot)
}

type Landmark = { x: number, z: number, w: number, d: number, r: number, solid?: boolean }
export const landmarks: Landmark[] = [
  { ...lighthouse, w: 0, d: 0, r: 2.7, solid: true },
  { ...cottage, w: 2.6, d: 2, r: .35, solid: true },
  { ...barn, w: 4, d: 5.4, r: .4, solid: true },
  { ...silo, w: 0, d: 0, r: 2.1, solid: true },
  { ...mill, w: 0, d: 0, r: 2.9, solid: true },
  { ...station, w: 5.6, d: 2.6, r: .3, solid: true },
  ...[-3.6, 3.6].map(dx => ({ x: station.x + dx, z: station.z - 7, w: 1, d: .3, r: .2 })),
  ...arch.feet.map(f => ({ ...f, w: 0, d: 0, r: 2.6, solid: true })),
  ...tents.map(([x, z]) => ({ x, z, w: 0, d: 0, r: 1.5 })),
  { x: camp.x, z: camp.z, w: 0, d: 0, r: .7 },
  { x: lookout.x + 3, z: lookout.z - 2.6, w: 0, d: 0, r: .3 },
  ...turbines.map(([x, z]) => ({ x, z, w: 0, d: 0, r: 1 })),
  ...shelters.map(([x, z], i) => ({ x, z, w: i ? .5 : 1.6, d: i ? 1.6 : .5, r: .2 })),
  ...picnic.map(([x, z]) => ({ x, z, w: .9, d: .5, r: .25 })),
  ...roadLamps.map(({ x, z }) => ({ x, z, w: 0, d: 0, r: .14 })),
  ...[...signs, ...ways].map(({ x, z }) => ({ x, z, w: 0, d: 0, r: .1 })),
  ...gates.flatMap(({ x, z }) => [-4.6, 4.6].map(dz => ({ x, z: z + dz, w: 0, d: 0, r: .3 }))),
  ...bales.map(([x, z]) => ({ x, z, w: 0, d: 0, r: .85 })),
]

// Repeatable random numbers: the woods grow the same for everyone.
let seed = 20261
export function random() {
  seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 1 | 0
  const t = Math.imul(seed ^ seed >>> 13, 3266489917)
  return ((t ^ t >>> 16) >>> 0) / 4294967296
}

const inField = (x: number, z: number, margin: number) =>
  fields.some(f => Math.abs(x - f.x) < f.w + margin && Math.abs(z - f.z) < f.d + margin)
const inTown = (x: number, z: number) => x > -29 && x < 73 && z < 60
export const free = (x: number, z: number, margin: number) => !inTown(x, z) && !inField(x, z, margin) && !nearWater({ x, z }, margin) && clearGround({ x, z }, margin)
  && !landmarks.some(o => Math.abs(x - o.x) < o.w + o.r + margin + 1.4 && Math.abs(z - o.z) < o.d + o.r + margin + 1.4)
  && Math.hypot(x - lookout.x, z - lookout.z) > 7 && Math.hypot(x - camp.x, z - camp.z) > 6.5
  && !(Math.abs(x - station.x) < 11 && Math.abs(z - station.z + 5) < 9)

export type Tree = { x: number, z: number, h: number, kind: 'pine' | 'aspen' | 'bush' | 'giant' }
export const woods: Tree[] = []
// Room each trunk keeps for itself, by kind and height.
const crown = { pine: .15, aspen: .19, bush: .34, giant: .2 }
const luck = generator(7), ground = thicket()
const smooth = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
function plant(x: number, z: number, kind: Tree['kind'], h: number, close = 1) {
  const room = crown[kind] * h * close, vx = x - lookout.x, vz = z - lookout.z, away = Math.hypot(vx, vz)
  // Nothing tall in the view from the lookout.
  const view = away < 46 && (vx * .74 - vz * .67) / away > .5
  if (view || z < -24 || !ground.fits(x, z, room) || !free(x, z, kind === 'bush' ? 1.1 : 1.5 + .07 * h) || tooSteep({ x, z })) return false
  ground.add(x, z, room)
  woods.push({ x, z, kind, h })
  return true
}
// Old trees settle first, in stands with glades between them. Younger ones come up around each,
// smaller the further from its shelter, and shrubs take the sunny edges.
for (let i = 0; i < 2160; i++) {
  const x = core.west - 8 + 256 * luck(), z = -26 + 176 * luck(), pick = luck(), size = luck(), chance = luck()
  const high = natural(x, z) > 21
  const wild = Math.max(high ? 1 : 0, smooth((-27 - x + 7 * (patches(x, z, 19, 3) - .5)) / 9) * smooth((60 - z + 9 * (patches(x, z, 23, 4) - .5)) / 9))
  const grove = patches(x, z, 24, 1), stand = patches(x, z, 31, 2)
  const cover = wild * (.12 + .88 * smooth((grove - .33) / .16)) + (1 - wild) * .62 * smooth((grove - .56) / .1)
  if (chance > cover) {
    // The odd tree that made it on its own, broad and full.
    if (chance > .991) plant(x, z, 'aspen', 6 + 4 * size, 1.5)
    else if (chance < cover + .07 && pick < .5) plant(x, z, 'bush', .7 + 1.3 * size ** 2)
    continue
  }
  const damp = nearWater({ x, z }, 7)
  const conifer = damp ? .12 : wild > .5 ? .72 + .5 * (stand - .4) : .08 + .9 * smooth((stand - .5) / .14)
  const kind = pick < conifer ? 'pine' : 'aspen', old = 1 - size ** 1.7
  const h = kind === 'pine' ? 8 + 9.5 * old : 5 + 5 * old
  if (!plant(x, z, kind, h)) continue
  for (let k = Math.floor(luck() ** 1.4 * 4.4); k > 0; k--) {
    const angle = luck() * Math.PI * 2, away = h * (.2 + .42 * luck()), young = luck(), bush = luck() < .28
    const grown = h * (.24 + .5 * young ** 1.6)
    plant(x + Math.sin(angle) * away, z + Math.cos(angle) * away, bush ? 'bush' : kind, bush ? .7 + 1.4 * young : grown, .72)
  }
}
// The avenues were lined with trees once; since then some grew crooked, some were lost.
for (const [from, to, line] of [[-55, -26, -1], [-55, -26, 1], [66, 98, -1], [66, 98, 1]] as const) {
  for (let x = from + 3 * luck(); x <= to; x += 6 + 4.5 * luck()) {
    const z = 33.2 + line * (6.1 + 1.3 * luck())
    if (luck() < .82 && free(x, z, 1.4) && ground.fits(x, z, 1)) woods.push({ x, z, kind: 'aspen', h: 4.8 + 3.4 * luck() })
  }
}
