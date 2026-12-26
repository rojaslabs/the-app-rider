import type { Point } from '../core/contracts'
import { shortcuts } from '../data/shortcuts'
import { island } from '../data/island'
import { eaglePeak } from './country'
import { natural, smooth, summit } from './landform'
import { curve, ringPoints, step } from './ringline'

export { townRoad } from './block'

export type Road = { points: readonly Point[], width: number, surface: 'street' | 'trail' }
export type RoadPoint = Point & { y: number, s: number } // s: metres from the start
export type Route = Omit<Road, 'points'> & {
  name: string, points: readonly RoadPoint[], length: number, closed: boolean
  deadEnd: boolean // ends at a door or a viewpoint instead of another road
  // Metres over which the surface follows the existing ground before taking its own profile.
  ease: [start: number, end: number]
}

const waterline = -29
// Average the ground along the way, so the road glides over small lumps.
function profile(points: readonly (Point & { s: number })[], closed: boolean, reach: number, floor: number, ends?: readonly [number | undefined, number | undefined]) {
  const raw = points.map(p => Math.max(floor, natural(p.x, p.z)))
  const n = points.length, k = Math.round(reach / step)
  // The bridge arches over the water between the two shores.
  const wet = points.map((p, i) => p.z < waterline + 3 ? i : -1).filter(i => i >= 0)
  const total = points[n - 1]!.s
  let y = raw
  for (let pass = 0; pass < 2; pass++) {
    y = y.map((_, i) => {
      let sum = 0, weight = 0
      for (let d = -k; d <= k; d++) {
        const j = closed ? (i + d + n - 1) % (n - 1) : i + d
        if (j < 0 || j >= n) continue
        const w = k + 1 - Math.abs(d)
        sum += w * y[j]!
        weight += w
      }
      return sum / weight
    })
  }
  if (closed && wet.length) {
    const first = wet[0]!, last = wet[wet.length - 1]!
    for (const i of wet) y[i] = y[i]! + 4.7 * Math.sin(Math.PI * (i - first) / (last - first)) ** 1.35
  }
  const [from, to] = ends ?? []
  return y.map((value, i) => {
    const s = points[i]!.s
    if (from !== undefined) value += (from - y[0]!) * smooth(1 - s / 26)
    if (to !== undefined) value += (to - y[n - 1]!) * smooth(1 - (total - s) / 26)
    return value
  })
}

// Never steeper than `grade`: the road cuts into the hill or stands on a bank instead. It stays level
// where it leaves another road.
function gentle(points: readonly { s: number }[], y: readonly number[], grade: number, [from, to]: readonly [number | undefined, number | undefined] = [undefined, undefined]) {
  const low = [...y], high = [...y], n = y.length
  for (let i = 1; i < n; i++) {
    const rise = grade * (points[i]!.s - points[i - 1]!.s)
    low[i] = Math.min(low[i]!, low[i - 1]! + rise)
    high[i] = Math.max(high[i]!, high[i - 1]! - rise)
  }
  for (let i = n - 2; i >= 0; i--) {
    const rise = grade * (points[i + 1]!.s - points[i]!.s)
    low[i] = Math.min(low[i]!, low[i + 1]! + rise)
    high[i] = Math.max(high[i]!, high[i + 1]! - rise)
  }
  const total = points[n - 1]!.s, flat = 9
  return low.map((v, i) => {
    let level = (v + high[i]!) / 2
    for (const [end, away] of [[from, points[i]!.s], [to, total - points[i]!.s]] as const) if (end !== undefined) {
      const spare = grade * Math.max(0, away - flat)
      level = Math.max(end - spare, Math.min(end + spare, level))
    }
    return level
  })
}

const ramp = (t: number) => .85 * t + .15 * smooth(t)

function route(name: string, surface: Road['surface'], width: number, points: readonly (readonly [number, number])[],
  options: { closed?: boolean, reach?: number, ease?: [number, number], ends?: readonly [number | undefined, number | undefined], bumps?: boolean, climb?: number, deadEnd?: boolean, grade?: number } = {}): Route {
  const { closed = false, reach = 15, ease = [0, 0], ends, bumps, climb, deadEnd = false, grade } = options
  const line = curve(points, closed)
  const level = profile(line, closed, reach, surface === 'street' ? 1.1 : .25, ends), y = grade ? gentle(line, level, grade, ends) : level
  const length = line[line.length - 1]!.s
  // A steady ramp from the first level to the last.
  if (climb !== undefined) {
    const from = ends?.[0] ?? y[0]!, level = ends?.[0] === undefined ? 14 : 9
    line.forEach((p, i) => {
      const t = (p.s - level) / (length - level - 6)
      if (t > 0) y[i] = from + (climb - from) * ramp(Math.min(1, t))
      else if (ends?.[0] !== undefined) y[i] = from
    })
  }
  return {
    name, surface, width, closed, ease, length, deadEnd,
    points: line.map((p, i) => ({ ...p, y: y[i]! + (bumps ? rollers(p.s, length) : 0) })),
  }
}

// Rolling lumps of the bike park, faded out near both ends.
const rollers = (s: number, length: number) => .3 * (1 - Math.cos(s * Math.PI * 2 / 12)) * smooth((s - 14) / 8) * smooth((length - s - 14) / 8)

export const at = (r: Route, x: number, z: number) => {
  let best = r.points[0]!, least = Infinity
  for (const p of r.points) { const far = (p.x - x) ** 2 + (p.z - z) ** 2; if (far < least) { least = far; best = p } }
  return best
}

export const ring = route('ring', 'street', 9, ringPoints, { closed: true, reach: 15 })

const junction = (x: number, z: number) => at(ring, x, z)
const west = junction(-62, 33), east = junction(107, 33), south = junction(45, 111)
const camp = junction(-64, -2), beach = junction(97, -28), hill = junction(-65, 3), cape = junction(105, -12)

const avenues = [
  route('west', 'street', 7, [[0, 33], [-16, 33], [-40, 33.5], [west.x, west.z]], { ease: [16, 0], climb: west.y }),
  route('east', 'street', 7, [[44, 33], [60, 33], [84, 32.5], [east.x, east.z]], { ease: [16, 0], ends: [undefined, east.y] }),
  route('south', 'street', 7, [[44, 30], [44.1, 38], [44.6, 56], [46, 82], [south.x, south.z]], { ease: [22, 0], ends: [undefined, south.y] }),
]
const joined = (r: Route, x: number, z: number) => at(r, x, z)

// Roads of the open country. The long one leaves the ring by the lighthouse, passes the harbour, the
// plain and the sierra, and comes back along the western shore: with the bridge it closes a loop.
const coastGate = junction(110, 11), lakeGate = junction(-60.5, -13), southGate = junction(45, 111)
const circuit = route('circuit', 'street', 9, [
  [coastGate.x, coastGate.z], [128, 9.5], [156, 15], [196, 30], [246, 38], [300, 47], [352, 52], [404, 56], [444, 78], [462, 122], [456, 172], [434, 220],
  [420, 272], [424, 326], [438, 380], [430, 436], [404, 486], [394, 540], [408, 596], [404, 652], [368, 700], [312, 722], [252, 726], [192, 742], [132, 762],
  [70, 774], [10, 776], [-46, 762], [-92, 734], [-122, 696], [-150, 664], [-192, 654], [-230, 672], [-268, 664], [-288, 628], [-296, 584], [-326, 548],
  [-372, 530], [-400, 494], [-396, 446], [-376, 404], [-378, 356], [-398, 306], [-396, 252], [-376, 204], [-382, 152], [-396, 104], [-380, 54], [-336, 24],
  [-280, 10], [-224, 0], [-168, -8], [-112, -13], [-80, -15], [lakeGate.x, lakeGate.z],
], { reach: 24, grade: .13, ends: [coastGate.y, lakeGate.y] })
const middle = (x: number, z: number) => at(circuit, x, z)
const plaza = middle(70, 774), cityGate = middle(424, 326)
const valley = route('valley', 'street', 7, [
  [southGate.x, southGate.z], [46.5, 128], [50, 156], [50, 196], [66, 232], [88, 276], [92, 326], [74, 376], [54, 424], [58, 478], [84, 526], [98, 576], [88, 630], [70, 684], [66, 730], [plaza.x, plaza.z],
], { reach: 21, grade: .13, ends: [southGate.y, plaza.y] })
const fork = at(valley, 90, 300)
const plainRoad = route('plain', 'street', 7, [
  [fork.x, fork.z], [128, 304], [176, 292], [226, 298], [276, 316], [330, 322], [380, 318], [cityGate.x, cityGate.z],
], { reach: 21, grade: .13, ends: [fork.y, cityGate.y] })
// Puerto Viejo: a street along the water between two gates of the coast road, and another through the middle.
const harbourWest = middle(323, 49), harbourEast = middle(447, 84), harbourGate = middle(386, 54)
const port = route('port', 'street', 7, [
  [harbourWest.x, harbourWest.z], [324, 24], [329, 0], [346, -10.5], [386, -11], [426, -10.5], [444, -1], [450, 22], [451, 52], [harbourEast.x, harbourEast.z],
], { reach: 9, grade: .12, ends: [harbourWest.y, harbourEast.y] })
const quayside = at(port, 386, -11)
const market = route('market', 'street', 7, [[harbourGate.x, harbourGate.z], [386, 30], [386, 10], [quayside.x, quayside.z]], { reach: 9, grade: .12, ends: [harbourGate.y, quayside.y] })
export const highways: readonly Route[] = [circuit, valley, plainRoad, port, market]
const parkWest = joined(avenues[2]!, 45.4, 74), parkEast = joined(avenues[1]!, 84, 32.5)
const woods = joined(avenues[0]!, -45, 33.4)
const paths = [
  // Along the beach, from the corner of town to the lighthouse.
  route('coast', 'trail', 3.4, [[42.6, -22.6], [48, -25], [58, -26], [74, -25.4], [88, -26], [beach.x, beach.z]], { reach: 8, ease: [12, 0], ends: [undefined, beach.y] }),
  route('lighthouse', 'trail', 3.4, [[cape.x, cape.z], [109, -11.5], [112.4, -13.6], [114.5, -16]], { reach: 5, ends: [cape.y, undefined], deadEnd: true }),
  // Through the pines and past the campsite.
  route('forest', 'trail', 3.4, [[woods.x, woods.z], [-43, 21], [-38, 7], [-42, -8], [-53, -6], [camp.x, camp.z]],
    { reach: 7, ends: [woods.y, camp.y] }),
  // Rollers through the fields.
  route('park', 'trail', 4, [[parkWest.x, parkWest.z], [58, 79], [74, 79], [85, 69], [86, 54], [84.5, 42], [parkEast.x, parkEast.z]],
    { reach: 9, ends: [parkWest.y, parkEast.y], bumps: true }),
  // Zigzag up the bench, between the lower and the upper cliffs.
  route('lookout', 'trail', 3.4, [[hill.x, hill.z], [-76, 3], [-88, 11], [-94, 24], [-86, 35], [-79, 46], [-86, 57], [-97, 65], [-97, 78], [-86, 86], [-76, 85]],
    { reach: 7, ends: [hill.y, undefined], climb: summit, deadEnd: true }),
]
// Short ways in: the forecourt of the service station, the barn and the mill.
const pumps = junction(61, 109), barnyard = junction(111, 60), sails = joined(paths[3]!, 68, 79.5)
const spurs = [
  route('station', 'street', 15, [[pumps.x, pumps.z], [61.6, 114], [62, 121.2]], { reach: 3, ends: [pumps.y, 9.2], deadEnd: true }),
  route('farm', 'trail', 3.6, [[barnyard.x, barnyard.z], [115.4, 61.6], [118.9, 63]], { reach: 4, ends: [barnyard.y, undefined], deadEnd: true }),
  route('mill', 'trail', 3, [[sails.x, sails.z], [69.8, 83], [70.4, 87]], { reach: 4, ends: [sails.y, undefined], deadEnd: true }),
]
// Gravel through the wild side of the country.
const orchard = at(valley, 56, 470), saddle = middle(-150, 664), pines = middle(-376, 204), cove = middle(-280, 10), quay = middle(246, 38)
const halfway = at(plainRoad, 226, 298), meadows = middle(252, 726), bankWest = middle(-46, 762), bankEast = middle(100, 768)
const tracks = [
  // Over the sierra, from the valley to the pass.
  route('sierra', 'trail', 3.8, [[orchard.x, orchard.z], [20, 486], [-22, 478], [-60, 500], [-92, 534], [-132, 540], [-160, 570], [-150, 612], [saddle.x, saddle.z]],
    { reach: 12, grade: .17, ends: [orchard.y, saddle.y] }),
  // Along the western pine forest.
  route('pines', 'trail', 3.6, [[pines.x, pines.z], [-344, 194], [-316, 166], [-322, 128], [-300, 92], [-304, 52], [cove.x, cove.z]],
    { reach: 12, grade: .17, ends: [pines.y, cove.y] }),
  // Between vineyards and hedges, from the coast road to the southern one.
  route('hedges', 'trail', 3.6, [[quay.x, quay.z], [262, 78], [270, 122], [246, 162], [252, 206], [232, 252], [halfway.x, halfway.z]],
    { reach: 12, grade: .17, ends: [quay.y, halfway.y] }),
  route('vines', 'trail', 3.6, [[halfway.x, halfway.z], [222, 340], [246, 388], [232, 438], [196, 480], [204, 534], [246, 572], [262, 624], [244, 672], [meadows.x, meadows.z]],
    { reach: 12, grade: .17, ends: [halfway.y, meadows.y] }),
  // Round the lagoon.
  route('lagoon', 'trail', 3.6, [[bankWest.x, bankWest.z], [-62, 802], [-66, 846], [-34, 886], [16, 898], [62, 880], [84, 840], [bankEast.x, bankEast.z]],
    { reach: 12, grade: .17, ends: [bankWest.y, bankEast.y] }),
]
// Ways to the doors of what stands a little apart, and one long way down from the pass.
const lane = (name: string, from: RoadPoint, points: readonly (readonly [number, number])[], width = 3.4) =>
  route(name, 'trail', width, [[from.x, from.z], ...points], { reach: 7, grade: .17, ends: [from.y, undefined], deadEnd: true })
const [sierra, pinewood, , , shoreline] = tracks as [Route, Route, Route, Route, Route]
const mysticNorth = at(pinewood, -316, 166), mysticSouth = at(sierra, -92, 534)
const mysticTrail = route('mystic', 'trail', 3.4, [
  [mysticNorth.x, mysticNorth.z], [-282, 184], [-250, 206], [-222, 236], [-180, 244], [-140, 256], [-135, 286],
  [-154, 314], [-188, 318], [-170, 368], [-142, 422], [-114, 476], [mysticSouth.x, mysticSouth.z],
], { reach: 12, grade: .17, ends: [mysticNorth.y, mysticSouth.y] })
const mysticGateN = at(mysticTrail, -222, 236), mysticGateS = at(mysticTrail, -188, 318)
const mysticWest = route('mysticwest', 'trail', 3.2, [
  [mysticGateN.x, mysticGateN.z], [-228, 272], [-222, 304], [mysticGateS.x, mysticGateS.z],
], { reach: 10, grade: .17, ends: [mysticGateN.y, mysticGateS.y] })
const mysticEastN = at(mysticTrail, -140, 256), mysticEastS = at(mysticTrail, -154, 314)
const mysticGlade = route('mysticglade', 'trail', 3.0, [
  [mysticEastN.x, mysticEastN.z], [-114, 240], [-104, 276], [-116, 314], [mysticEastS.x, mysticEastS.z],
], { reach: 10, grade: .17, ends: [mysticEastN.y, mysticEastS.y] })
const mysticRidgeN = at(mysticWest, -228, 272), mysticRidgeS = at(mysticTrail, -170, 368)
const mysticRidge = route('mysticridge', 'trail', 3.0, [
  [mysticRidgeN.x, mysticRidgeN.z], [-258, 286], [-254, 326], [-218, 344], [mysticRidgeS.x, mysticRidgeS.z],
], { reach: 10, grade: .17, ends: [mysticRidgeN.y, mysticRidgeS.y] })
const eagleGate = middle(-268, 664)
const eagleTrail = route('eagle', 'trail', 2.8, [
  [eagleGate.x, eagleGate.z], [-288, 696], [-346, 704], [-398, 734], [-362, 756], [-292, 750],
  [-312, 790], [-362, 816], [-345, 796], [eaglePeak.x, eaglePeak.z],
], { reach: 6, ends: [eagleGate.y, undefined], climb: eaglePeak.top, deadEnd: true })
const summitGate = middle(-230, 672), finish = at(shoreline, -66, 846)
const descentRoute = route('descent', 'trail', 3.6, [[summitGate.x, summitGate.z], [-238, 706], [-214, 738], [-232, 776], [-204, 812], [-164, 800], [-140, 830], [-108, 858], [finish.x, finish.z]],
  { reach: 10, grade: .125, ends: [summitGate.y, finish.y], bumps: true })
const bikeParkStart = middle(434, 220), bikeParkEnd = middle(420, 272)
const bikeParkTrail = route('bikepark', 'trail', 3.6, [
  [bikeParkStart.x, bikeParkStart.z], [458, 218], [482, 232], [486, 260], [464, 278], [440, 274], [bikeParkEnd.x, bikeParkEnd.z],
], { reach: 8, grade: .15, ends: [bikeParkStart.y, bikeParkEnd.y], bumps: true })
const tulipGate = middle(252, 726)
const tulipTrail = route('tulips', 'trail', 3.6, [
  [tulipGate.x, tulipGate.z], [238, 760], [222, 796], [210, 825], [232, 858], [256, 892], [285, 902], [312, 902], [336, 902],
], { reach: 8, grade: .15, ends: [tulipGate.y, undefined], deadEnd: true })
const lanes = [
  mysticTrail, mysticWest, mysticGlade, mysticRidge, eagleTrail, descentRoute, bikeParkTrail, tulipTrail,
  lane('canyon', middle(-376, 404), [[-346, 412], [-316, 420], [-292, 424]]),
  lane('springs', at(descentRoute, -140, 830), [[-162, 848], [-178, 865]]),
  lane('botanic', middle(424, 446), [[438, 456], [448, 470]]),
  lane('oldlight', middle(-280, 10), [[-304, -2], [-326, -12], [-340, -17]]),
  lane('fair', at(plainRoad, 254, 308), [[254, 300], [254, 291]], 4.4),
  lane('observatory', middle(-300, 577), [[-286, 563], [-271, 551]]),
  lane('castle', at(sierra, -132, 540), [[-138, 528], [-147, 513]]),
  lane('maze', at(shoreline, 68, 874), [[74, 888], [81, 898.6]]),
  lane('airfield', middle(432, 352), [[450, 350], [468, 348]]),
  lane('cinema', middle(421, 262), [[411, 257], [401, 252]], 4.4),
  lane('treehouse', at(pinewood, -300, 92), [[-287, 104], [-273, 118]]),
  lane('bandstand', at(valley, 90, 334), [[72, 337], [53, 335]]),
  lane('breeze', middle(404, 584), [[419, 578], [433, 573]]),
  lane('mine', middle(-326, 548), [[-340, 562], [-352, 578]]),
  // Behind an old gate until somebody breaks it. Last of all, so no other road changes its rank.
  ...shortcuts.map(o => route(o.id, 'trail', 2.8, o.line, { reach: 6, ease: [12, 12] })),
]
// The old pier reaches out over the lake: its boards are drawn with the harbour.
const pier = route('pier', 'street', 5, [[quayside.x, quayside.z], [386, -22], [386, -40], [386, -76]], { reach: 3, ends: [quayside.y, undefined], climb: 1.3, deadEnd: true })
// A level promenade around eight blocks. The three avenues host the short cross streets.
function cityStreet(name: string, width: number, line: readonly (readonly [number, number])[], closed = false): Route {
  const points = curve(line, closed).map(p => ({ ...p, y: island.level }))
  return { name, width, surface: 'street', closed, points, length: points.at(-1)!.s, ease: [0, 0], deadEnd: false }
}
const promenade = cityStreet('promenade', 8, [
  [22, -176], [-30, -176], [-60, -176], [-76, -177], [-83, -186], [-82, -209], [-82, -250], [-82, -291],
  [-83, -314], [-76, -323], [-60, -324], [-30, -324], [22, -324], [74, -324], [104, -324], [120, -323],
  [127, -314], [126, -291], [126, -250], [126, -209], [127, -186], [120, -177], [104, -176], [74, -176],
], true)
const blocks = [-82, -30, 22, 74, 126]
export const cityHosts = [promenade, ...blocks.slice(1, -1).map((x, i) =>
  cityStreet('avenue' + i, x === island.x ? 10 : 7, [[x, -176], [x, -324]]))]
const crossStreets = blocks.slice(1).map((x, i) => cityStreet('arcade' + i, 8, [[blocks[i]!, island.z], [x, island.z]]))
const crown = junction(island.x, -66)
export const causeway = cityStreet('causeway', 10, [[island.x, -66], [island.x, -176]])
for (const p of causeway.points) p.y += (crown.y - island.level) * smooth((p.z + 132) / 54)
export const islandSpan = causeway.points.filter(p => p.z > island.landing)
export const railOffset = causeway.width / 2 + .1
export const routes: readonly Route[] = [ring, ...avenues, ...highways, ...paths, ...spurs, ...tracks, ...lanes, pier, ...cityHosts, ...crossStreets, causeway]

type Piece = { route: Route, a: RoadPoint, b: RoadPoint, rank: number }
export type RoadHit = { route: Route, distance: number, side: number, s: number, y: number, x: number, z: number, own: number, rank: number, past: boolean }

// Pieces indexed by eight-metre cells, each listed wherever it can matter.
const cell = 8, influence = 22
const cells = new Map<number, Piece[]>(), square = (cx: number, cz: number) => (cx + 5000) * 10000 + cz + 5000
const piecesNear = (p: Point) => cells.get(square(Math.floor(p.x / cell), Math.floor(p.z / cell)))
routes.forEach((r, rank) => {
  for (let i = 1; i < r.points.length; i++) {
    const a = r.points[i - 1]!, b = r.points[i]!, reach = influence + 1
    for (let cx = Math.floor((Math.min(a.x, b.x) - reach) / cell); cx <= Math.floor((Math.max(a.x, b.x) + reach) / cell); cx++) {
      for (let cz = Math.floor((Math.min(a.z, b.z) - reach) / cell); cz <= Math.floor((Math.max(a.z, b.z) + reach) / cell); cz++) {
        const key = square(cx, cz)
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key)!.push({ route: r, a, b, rank })
      }
    }
  }
})

// Asked for thousands of times while the land is built, so it stays apart from the full answer.
function distanceTo({ a, b }: Piece, p: Point) {
  const dx = b.x - a.x, dz = b.z - a.z, px = p.x - a.x, pz = p.z - a.z
  const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (dx * dx + dz * dz)))
  return Math.sqrt((px - dx * t) ** 2 + (pz - dz * t) ** 2)
}

function probe({ route: r, a, b, rank }: Piece, p: Point): RoadHit {
  const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (length * length)))
  const x = a.x + dx * t, z = a.z + dz * t, s = a.s + (b.s - a.s) * t
  const side = ((p.x - a.x) * -dz + (p.z - a.z) * dx) / length
  const own = Math.min(r.ease[0] ? smooth((s - 5) / r.ease[0]) : 1, r.ease[1] ? smooth((r.length - s - 5) / r.ease[1]) : 1)
  // Beyond the end of a road that stops in the middle of another one.
  const past = !r.closed && ((s <= 0 && r.ease[0] === 0) || s >= r.length) && Math.hypot(p.x - x, p.z - z) > .01
  return { route: r, distance: Math.hypot(p.x - x, p.z - z), side, s, y: a.y + (b.y - a.y) * t, x, z, own, rank, past }
}

// Every road within reach, once each, with the closest point on it.
export function roadsNear(p: Point) {
  const found: { piece: Piece, away: number }[] = []
  for (const piece of piecesNear(p) ?? []) {
    const away = distanceTo(piece, p)
    if (away - piece.route.width / 2 >= influence) continue
    const known = found.find(o => o.piece.route === piece.route)
    if (!known) found.push({ piece, away })
    else if (away < known.away) Object.assign(known, { piece, away })
  }
  return found.map(o => probe(o.piece, p))
}

// The road at a point: the widest one covering it, or else whichever edge is closest.
export function roadAt(p: Point, margin = influence): RoadHit | undefined {
  const pieces = piecesNear(p)
  if (!pieces) return
  let best: RoadHit | undefined, edge = Infinity, order = Infinity
  for (const piece of pieces) {
    const out = distanceTo(piece, p) - piece.route.width / 2
    if (out > margin || out > Math.max(edge, 0)) continue
    const hit = probe(piece, p)
    // No road reaches back beyond the one it starts from.
    if (hit.past && hit.s <= 0) continue
    const inside = out <= 0, covered = edge <= 0
    const better = inside && covered ? piece.rank < order || (piece.rank === order && out < edge) : out < edge
    if (better) { best = hit; edge = out; order = piece.rank }
  }
  return best
}

export const onBridge = (z: number) => z < waterline && z > island.landing

// Level of the finished surface, valid across the road and a little beyond.
export function roadLevel(hit: RoadHit, p: Point) {
  let level = hit.y
  if (hit.own < 1) {
    const land = natural(p.x, p.z)
    level = land + (hit.y - land) * hit.own
  }
  if (!hit.rank) return level
  // Minor roads lean into the major one they meet, without a step at its edge.
  for (const main of roadsNear(p)) {
    if (main.rank >= hit.rank || main.past) continue
    const t = 1 - smooth((main.distance - main.route.width / 2) / 9)
    if (t && main.own >= 1) level += (main.y - level) * t
  }
  return level
}

// Clear ground for scenery: no road within `margin` metres of its edge.
export const clearOfRoads = (p: Point, margin: number) => {
  const hit = roadAt(p, margin)
  return !hit || hit.distance - hit.route.width / 2 > margin
}
