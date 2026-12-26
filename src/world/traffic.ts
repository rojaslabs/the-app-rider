import { Group, Vector3 } from 'three'
import type { Point, Sounding, Tail } from '../core/contracts'
import { carKit, settle } from './cars'
import { fleet, type Horn, type VehicleId, type VehicleType } from './fleet'
import { height } from './relief'
import { cityHosts, highways, ring, type Route } from './roads'
import { createRope, type Rope } from './rope'
import { halts } from './stops/bus'
import { movers } from './terrain'

const network: readonly Route[] = [ring, ...highways]
// Where a road starts or ends on another one.
type Gate = { host: Route, at: number, guest: Route, end: 0 | 1 }
const gates: Gate[] = highways.flatMap(guest => ([0, 1] as const).map(end => {
  const tip = guest.points[end ? guest.points.length - 1 : 0]!
  let best = { host: ring, at: 0, away: Infinity }
  for (const host of network) if (host !== guest) for (const p of host.points) {
    const away = Math.hypot(p.x - tip.x, p.z - tip.z)
    if (away < best.away) best = { host, at: p.s, away }
  }
  return { host: best.host, at: best.at, guest, end }
}))

const cityLoop = cityHosts[0]!, cityAvenues = cityHosts.slice(1)
const cityGates: Gate[] = cityAvenues.flatMap(guest => ([0, 1] as const).map(end => {
  const tip = guest.points[end ? guest.points.length - 1 : 0]!
  let best = { host: cityLoop, at: 0, away: Infinity }
  for (const p of cityLoop.points) {
    const away = Math.hypot(p.x - tip.x, p.z - tip.z)
    if (away < best.away) best = { host: cityLoop, at: p.s, away }
  }
  return { host: best.host, at: best.at, guest, end }
}))

type Heading = { x: number, z: number, ux: number, uz: number, halt?: boolean }
// On the right-hand lane, `s` metres from the start of a road, going up (1) or down (-1) its length.
function onLane(route: Route, s: number, way: number): Heading {
  const { points, length, closed } = route, at = closed ? (s % length + length) % length : Math.max(0, Math.min(length, s))
  const step = points[1]!.s, last = points.length - 1, i = Math.min(last - 1, Math.floor(at / step)), a = points[i]!, b = points[i + 1]!, t = (at - a.s) / (b.s - a.s)
  // Blend directions so the cars do not turn in facets.
  const before = points[i ? i - 1 : closed ? last - 1 : 0]!, after = points[i + 2 <= last ? i + 2 : closed ? 1 : last]!
  const dx = (b.x - before.x) * (1 - t) + (after.x - a.x) * t, dz = (b.z - before.z) * (1 - t) + (after.z - a.z) * t
  const l = Math.hypot(dx, dz), ux = dx / l * way, uz = dz / l * way, lane = Math.min(2.2, route.width / 4)
  return { x: a.x + (b.x - a.x) * t - uz * lane, z: a.z + (b.z - a.z) * t + ux * lane, ux, uz }
}

// Whether the lie of the land stands between two points, for somebody on a bicycle.
function hidden(a: Point, b: Point) {
  const from = height(a) + 1.7, to = height(b) + 1.9
  for (let i = 1; i < 16; i++) { const t = i / 16; if (height({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }) > from + (to - from) * t + .3) return true }
  return false
}

// A vehicle and all that goes with it. The special ones that are not on the road wait for their turn.
type Outfit = {
  type: VehicleType, model: Group, body: { x: number, z: number, r: number, velocity: Point }[]
  rope: Rope | undefined, voice: { -readonly [K in keyof Sounding]: Sounding[K] } | undefined
}
type Car = Outfit & {
  outfit: Outfit
  roams: boolean, special: boolean, city?: boolean
  // The way ahead as a line of points three metres apart, how far along it the car is, and where it ends.
  // `behind` has the last ones it went by, the closest first: a long one still has its rear axle there.
  path: Heading[], behind: Heading[], gone: number, route: Route, s: number, way: number
  // Seconds left at a bus stop, and whether there is one just ahead.
  halt: number, halting: boolean
  speed: number, waiting: number, stuck: number, blocker: Car | undefined
  // How far to the right of its lane it keeps to get past the rider, and how much it turns for that.
  shift: number, lean: number
  // Seconds left going slowly after the bell, going fast after the rider let go, not overtaking again,
  // and until it looks for a better place. `idle` counts since it last had to do with the rider.
  heed: number, after: number, calm: number, look: number, idle: number
}
const stride = 3, turn = 9
// Room to spare: beside whatever is in the way, beside the rider, and ahead of the bumper for them.
const beside = .1, elbow = 1, distance = 1.9
// The special ones hear the bell from here. They turn up between these distances, closer when it is
// behind the rider's back.
const hearing = 25, near = 170, far = 340, back = 110
// As fast as the rider, they would never meet. So they make up ground while far behind, overtake at a
// steady pace, and leave the rider in peace for a while. Those that never get to `quick` wait ahead.
const close = 45, peace = 50, quick = 8
// To get past a slower rider: how fast it moves aside, how far, and the empty road it needs ahead: at
// least so much, and what both sides cover meanwhile when it takes longer.
const aside = 1.5, leftmost = -2.6, rightmost = .95, empty = 55, oncoming = 12
// Coming to a bus stop: how gently it brakes, and from how far away it keeps to the edge of the road.
const gentle = 1.5, kerb = 24
// From this length on, everybody looks twice before crossing its way.
const long = 6
// How far apart two of them must be to stop minding each other.
const sight = (a: VehicleType, b: VehicleType) => 34 + (a.length + b.length) / 2 - fleet.car.length

// Cars keep to the right, follow each other, give way at junctions and wait behind the rider. Some
// belong to the ring road. The others roam the country around the rider, wherever that is. The special
// ones keep to their own roads and do something for the rider. With a number, that many are out at
// once, each time of another kind; with a list, always those.
export function createTraffic(count = 6, roaming = 0, random = Math.random, specials: number | readonly VehicleId[] = 0, taxis = 0) {
  const root = new Group(), { build, lamps } = carKit(), sounds: Sounding[] = []
  for (const [lamp, colour] of [[lamps.front, '#fff0c4'], [lamps.rear, '#ff2a1c']] as const) lamp.emissive.set(colour)

  function start(car: Car, route: Route, s: number, way: number) {
    Object.assign(car, { route, s, way, path: [onLane(route, s, way)], behind: [1, 2].map(k => onLane(route, s - way * stride * k, way)), gone: 0, halt: 0, halting: false, speed: Math.min(8, car.type.pace.open), waiting: 0, stuck: 0, blocker: undefined, shift: 0, lean: 0, heed: 0, after: 0, calm: 0, idle: 0 })
    extend(car)
  }
  // A smooth bend from the end of the path to a lane of another road.
  function join(car: Car, route: Route, s: number, way: number) {
    const a = car.path[car.path.length - 1]!, b = onLane(route, s, way), reach = Math.hypot(b.x - a.x, b.z - a.z) * .58, n = 6
    const bend = (t: number) => {
      const u = 1 - t, k = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3] as const
      const mix = (p: number, dp: number, q: number, dq: number) => k[0] * p + k[1] * (p + dp * reach) + k[2] * (q - dq * reach) + k[3] * q
      return { x: mix(a.x, a.ux, b.x, b.ux), z: mix(a.z, a.uz, b.z, b.uz) }
    }
    for (let i = 1; i <= n; i++) {
      const p = bend(i / n), q = bend(i / n - .02), l = Math.hypot(p.x - q.x, p.z - q.z) || 1
      car.path.push({ ...p, ux: (p.x - q.x) / l, uz: (p.z - q.z) / l })
    }
    Object.assign(car, { route, s, way })
  }
  const allowed = (type: VehicleType, road: Route) => type.routes === 'all' || type.routes.includes(road.name)
  // On somebody else's road only to change to its own: whichever way brings it back sooner.
  function homeward(car: Car, from: Gate) {
    const { host } = from, exits = gates.filter(g => g.host === host && g !== from && allowed(car.type, g.guest))
    const ahead = (way: number) => Math.min(...exits.map(g => ((way * (g.at - from.at)) % host.length + host.length) % host.length))
    return ahead(1) < ahead(-1) ? 1 : -1
  }
  function extend(car: Car) {
    const netGates = car.city ? cityGates : gates
    while (car.path.length * stride < 66 + car.gone) {
      const { route, s, way } = car, next = s + way * stride
      const passes = (at: number) => { const ahead = way * (at - s), d = route.closed ? (ahead % route.length + route.length) % route.length : ahead; return d > turn && d <= turn + stride }
      const exit = (car.roams || car.special || car.city) && netGates.find(g => g.host === route && passes(g.at) && allowed(car.type, g.guest))
      if (exit && (car.special || random() < (car.city ? .35 : .45))) {
        join(car, exit.guest, exit.end ? exit.guest.length - turn : turn, exit.end ? -1 : 1)
        continue
      }
      if (!route.closed && (next < turn || next > route.length - turn)) {
        const gate = netGates.find(g => g.guest === route && g.end === (way > 0 ? 1 : 0))!, side = car.special ? homeward(car, gate) : random() < .5 ? -1 : 1
        join(car, gate.host, gate.at + side * turn, side)
        continue
      }
      const stop = car.type.stops ? halts.find(o => o.route === route && o.way === way && (o.s - s) * way > 0 && (o.s - next) * way <= 0) : undefined
      car.s = stop?.s ?? next
      car.path.push(stop ? { ...onLane(route, stop.s, way), halt: true } : onLane(route, next, way))
    }
  }
  function outfit(type: VehicleType, i = 0): Outfit {
    const model = build(type, type.colours[i % type.colours.length]!), rope = type.tow && !type.tow.rail ? createRope(type.tow.rope) : undefined
    model.visible = false
    root.add(model)
    if (rope) {
      rope.mesh.visible = false
      root.add(rope.mesh)
    }
    const velocity = { x: 0, z: 0 }
    return { type, model, rope, body: type.circles.map(({ r }) => ({ x: 0, z: 0, r, velocity })), voice: type.voice ? { id: `${type.id} ${i}`, sound: type.voice, x: 0, z: 0 } : undefined }
  }
  // Every kind is built from the start, so nothing has to be prepared halfway through a ride.
  const spare = typeof specials === 'number' ? Object.values<VehicleType>(fleet).filter(o => o.share > 0).map(type => outfit(type)) : []
  // One of those waiting, by how often each of them turns up.
  function lucky() {
    let pick = random() * spare.reduce((sum, o) => sum + o.type.share, 0)
    return spare.find(o => (pick -= o.type.share) < 0) ?? spare[0]!
  }
  function release({ body, voice }: Outfit) {
    for (const b of body) movers.splice(movers.indexOf(b), 1)
    if (voice) sounds.splice(sounds.indexOf(voice), 1)
  }
  function wear(car: Car, next: Outfit) {
    const { outfit: old } = car
    if (old) {
      release(old)
      old.model.visible = false
      if (old.rope) old.rope.mesh.visible = false
      spare.push(old)
    }
    const i = spare.indexOf(next)
    if (i >= 0) spare.splice(i, 1)
    Object.assign(car, next, { outfit: next })
    next.model.visible = true
    movers.push(...next.body)
    if (next.voice) sounds.push(next.voice)
  }
  const chosen = typeof specials === 'number' ? Array.from<undefined>({ length: Math.min(specials, spare.length) }) : specials
  const baseCount = count + roaming + chosen.length
  const cars: Car[] = Array.from({ length: baseCount + taxis }, (_, i) => {
    const city = i >= baseCount
    const special = !city && i >= count + roaming, id = city ? 'taxi' : special ? chosen[i - count - roaming] : 'car'
    const car = { roams: !city && i >= count && !special, special, city, look: 0 } as Car
    wear(car, id ? outfit(fleet[id], i) : lucky())
    if (i < count) start(car, ring, ring.length * i / count + 20, i % 2 ? 1 : -1)
    if (city) {
      const k = i - baseCount
      start(car, cityLoop, cityLoop.length * k / taxis + 18, k % 2 ? 1 : -1)
    }
    return car
  })
  // Out of sight, but coming: that is where the roaming cars appear.
  function appear(car: Car, rider: Point) {
    const total = network.reduce((sum, o) => sum + o.length, 0)
    for (let attempt = 0; attempt < 40; attempt++) {
      let pick = random() * total
      const route = network.find(o => (pick -= o.length) < 0) ?? ring, s = turn + 1 + random() * (route.length - 2 * turn - 2)
      const p = onLane(route, s, 1), away = Math.hypot(p.x - rider.x, p.z - rider.z)
      if (away < 170 || away > 340 || cars.some(o => o !== car && o.path && Math.hypot(o.model.position.x - p.x, o.model.position.z - p.z) < sight(car.type, o.type) - 8)) continue
      start(car, route, s, (rider.x - p.x) * p.ux + (rider.z - p.z) * p.uz > 0 ? 1 : -1)
      return
    }
    // The rider is too far from any road.
    if (!car.path) start(car, ring, random() * ring.length, 1)
  }
  // A special one turns up on its own roads, out of sight and on its way to the rider: better from
  // behind, going the same way, and best of all up a long climb. A slow one, ahead, to be caught.
  function seek(type: VehicleType, car: Car, rider: Point) {
    const slow = (type.pace.chase ?? type.pace.open) < quick
    const found: { route: Route, s: number, way: number, score: number, away: number, p: Point }[] = []
    for (const route of network) if (route !== ring && allowed(type, route)) for (let s = turn + 1 + random() * 24; s < route.length - turn; s += 24) for (const way of [1, -1]) {
      const p = onLane(route, s, way), away = Math.hypot(p.x - rider.x, p.z - rider.z)
      // Riders only look ahead.
      const behind = (p.x - rider.x) * pace.x + (p.z - rider.z) * pace.z < -.5 * away * Math.hypot(pace.x, pace.z) && Math.hypot(pace.x, pace.z) > 2
      if (away < (behind || slow ? back : near) || away > far || cars.some(o => o !== car && o.path && Math.hypot(o.model.position.x - p.x, o.model.position.z - p.z) < sight(type, o.type) - 8)) continue
      // What the way ahead is like, up to where the rider is.
      let least = away, until = 0
      for (let d = 24; d < 480; d += 24) {
        const at = s + way * d
        if (at < 0 || at > route.length) break
        const q = onLane(route, at, way), gap = Math.hypot(q.x - rider.x, q.z - rider.z)
        if (gap < least) { least = gap; until = d }
      }
      const meet = onLane(route, s + way * until, way), rise = height(meet) - height(p)
      const along = (meet.ux * pace.x + meet.uz * pace.z) / Math.max(1, Math.hypot(pace.x, pace.z))
      const score = (least < 40 ? 3 : least < away - 60 ? 1.5 : 0) + Math.max(-.5, Math.min(1.5, rise / 14)) + 1.2 * along + (slow ? behind ? -2 : 1.5 * along : behind ? .4 + 1.6 * (1 - away / far) : 0) + .8 * random()
      found.push({ route, s, way, score, away: behind ? far : away, p })
    }
    found.sort((a, b) => b.score - a.score)
    return found.find(o => o.away > 260 || hidden(rider, o.p))
  }
  function arrive(car: Car, rider: Point) {
    const next = car.path && spare.length ? lucky() : car.outfit, best = seek(next.type, car, rider)
    if (best) {
      if (next !== car.outfit) wear(car, next)
      start(car, best.route, best.s, best.way)
    } else if (!car.path) {
      const route = network.find(o => o !== ring && allowed(car.type, o))!
      start(car, route, turn + 1 + random() * (route.length - 2 * turn - 2), 1)
    }
    return !!best
  }
  // Which way to lean out of the lane to get past somebody slow, if there is room.
  function dodge(car: Car, rider: Point, cruise: number) {
    const { x, z } = car.model.position, { type, shift } = car, half = type.length / 2, room = type.width / 2 + elbow + .15
    const at = car.path[0]!, beside = (rider.x - x) * at.ux + (rider.z - z) * at.uz
    let side = Infinity
    if (Math.abs(beside) < half) side = (rider.z - z) * at.ux - (rider.x - x) * at.uz + shift
    else if (beside > 0 && Math.hypot(rider.x - x, rider.z - z) < 26) {
      let least = Infinity
      for (const p of car.path) {
        const dx = rider.x - p.x, dz = rider.z - p.z, away = Math.hypot(dx, dz)
        if (away < least) { least = away; side = dz * p.ux - dx * p.uz }
      }
    }
    const going = Math.hypot(pace.x, pace.z), clear = (type.length + 6) / Math.max(1, cruise - going) * (cruise + oncoming)
    if (Math.abs(side) >= room || going > .92 * cruise) return 0
    const left = side - room, right = side + room, passed = Math.abs(beside) < half && Math.abs(shift) > .5
    const free = left >= leftmost && !cars.some(o => {
      if (o === car || !o.path) return false
      const dx = o.model.position.x - x, dz = o.model.position.z - z, ahead = dx * at.ux + dz * at.uz
      return ahead > -6 && Math.hypot(dx, dz) < Math.max(empty, Math.min(130, clear)) && o.path[0]!.ux * at.ux + o.path[0]!.uz * at.uz < .3
    })
    if (right <= rightmost && (!free || right < -left)) return right
    // Halfway through there is no going back.
    return free ? left : passed ? Math.max(shift, -2.35) : 0
  }
  // Which way the road runs `d` metres ahead of the middle, or behind it.
  function bearing({ path, behind, gone }: Car, d: number, out: { x: number, z: number }) {
    let at = gone + d, a = path[0]!, b = path[1]!, l = Math.hypot(b.x - a.x, b.z - a.z)
    for (let i = 2; at > l && i < path.length; i++) {
      at -= l
      a = b
      b = path[i]!
      l = Math.hypot(b.x - a.x, b.z - a.z)
    }
    for (let i = 0; at < 0 && i < behind.length; i++) {
      b = a
      a = behind[i]!
      l = Math.hypot(b.x - a.x, b.z - a.z)
      at += l
    }
    const t = Math.max(0, Math.min(1, at / (l || 1)))
    out.x = a.ux + (b.ux - a.ux) * t
    out.z = a.uz + (b.uz - a.uz) * t
  }
  const front = { x: 0, z: 0 }, rear = { x: 0, z: 0 }
  function place(car: Car) {
    const { path, behind, lean, type: { axle } } = car
    while (path.length > 2) {
      const l = Math.hypot(path[1]!.x - path[0]!.x, path[1]!.z - path[0]!.z)
      if (car.gone < l) break
      car.gone -= l
      behind.pop()
      behind.unshift(path.shift()!)
    }
    const a = path[0]!, b = path[1]!, t = car.gone / (Math.hypot(b.x - a.x, b.z - a.z) || 1)
    // Both axles follow the lane: a long one points from one to the other and cuts the corner a little
    // with its middle, instead of sweeping the other lane with its ends.
    bearing(car, axle, front)
    bearing(car, -axle, rear)
    const vx = front.x + rear.x, vz = front.z + rear.z, l = Math.hypot(vx, vz), ux = vx / l, uz = vz / l, yaw = Math.atan2(ux, uz) - lean
    const shift = car.shift + axle / 4 * (rear.x * front.z - rear.z * front.x)
    const x = a.x + (b.x - a.x) * t - uz * shift, z = a.z + (b.z - a.z) * t + ux * shift
    settle(car.model, x, z, yaw, car.type.axle)
    Object.assign(car.body[0]!.velocity, { x: Math.sin(yaw) * car.speed, z: Math.cos(yaw) * car.speed })
    car.type.circles.forEach(({ at }, i) => Object.assign(car.body[i]!, { x: x + Math.sin(yaw) * at, z: z + Math.cos(yaw) * at }))
  }

  // It takes a long one a while to get across, and nobody should be there meanwhile: the others let it
  // go first if they can still stop, and it waits for those that cannot. Metres left before the spot
  // where this one would meet somebody who comes from another side, if it is the one to wait.
  function crossing(car: Car, others: readonly Car[]) {
    const { type, path } = car, half = type.length / 2, own = Math.max(3, car.speed), index = cars.indexOf(car)
    for (const o of others) {
      const first = o.type.length > long && (type.length <= long || cars.indexOf(o) < index)
      if (!o.path || o.stuck > 1 || o.halt || (!first && type.length <= long)) continue
      const reach = (type.width + o.type.width) / 2 + .3, body = o.type.length / 2, speed = Math.max(2, o.speed)
      let far = -car.gone
      for (let i = 1; i < path.length && far < 32; i++) {
        const p = path[i]!, q = path[i - 1]!
        far += Math.hypot(p.x - q.x, p.z - q.z)
        const left = far - half - reach
        if (left < 0 || (first && left < stopping(car))) continue
        let along = -o.gone
        for (let j = 1; j < o.path.length && along < 40; j++) {
          const a = o.path[j]!, b = o.path[j - 1]!
          along += Math.hypot(a.x - b.x, a.z - b.z)
          if (a.ux * p.ux + a.uz * p.uz > .97 || Math.hypot(a.x - p.x, a.z - p.z) > reach) continue
          if (!first && along - body - reach > stopping(o)) continue
          if ((along - body) / speed < (far + half) / own + .4 && (along + body) / speed > (far - half) / own - .4) return left
        }
      }
    }
    return Infinity
  }
  const stopping = (car: Car) => car.speed ** 2 / 10

  // Whether whoever is in the way is only waiting for its passengers, or for somebody who does.
  function boarding(car: Car | undefined) {
    for (let k = 0; car && k < 6; k++, car = car.blocker) if (car.halt) return true
    return false
  }

  // The rider's own speed, worked out from one frame to the next.
  const pace = { x: 0, z: 0 }, last = { x: 0, z: 0, known: false }
  let offered: Car | undefined, tightened = false
  const knot = new Vector3()
  const tied = (car: Car) => car.model.localToWorld(knot.set(0, car.type.tow!.height, -car.type.length / 2 - .06))
  const engine = { near: 0, speed: 0, effort: 0, pitch: 1 }

  // Returns true on the frame somebody loses their patience. `hand` is where the rider holds the rope
  // that `anchor` offered, while they do.
  function update(dt: number, rider: Point, night: number, hand?: Vector3) {
    let honk = false
    if (dt > 0 && last.known && Math.hypot(rider.x - last.x, rider.z - last.z) < 25 * dt + .5) {
      const blend = 1 - Math.exp(-6 * dt)
      pace.x += ((rider.x - last.x) / dt - pace.x) * blend
      pace.z += ((rider.z - last.z) / dt - pace.z) * blend
    }
    Object.assign(last, { x: rider.x, z: rider.z, known: true })
    tightened = false
    engine.near = 0
    for (const car of cars) {
      const pulling = !!hand && car === offered
      let away = 0
      if (car.special) {
        const { x, z } = car.model.position
        away = car.path ? Math.hypot(x - rider.x, z - rider.z) : Infinity
        car.look -= dt
        // Never with somebody on the rope, and only once it is out of sight and leaving.
        const { ux = 0, uz = 0 } = car.path?.[0] ?? {}, leaving = (rider.x - x) * ux + (rider.z - z) * uz < 0
        if (!pulling && car.look <= 0 && (away > 390 || ((leaving || car.stuck > 9 || car.idle > 45) && away > 120 && hidden(rider, { x, z })))) {
          if (arrive(car, rider)) place(car)
          else if (away === Infinity) place(car)
          car.look = 2
          away = Math.hypot(car.model.position.x - rider.x, car.model.position.z - rider.z)
        }
        car.model.visible = away < 420
      }
      if (car.roams) {
        const { x, z } = car.model.position, away = car.path ? Math.hypot(x - rider.x, z - rider.z) : Infinity
        if (away > 390 || (car.stuck > 9 && away > 120)) {
          appear(car, rider)
          place(car)
        }
        car.model.visible = away < 420
      }
      if (car.city) {
        const { x, z } = car.model.position
        car.model.visible = Math.hypot(x - rider.x, z - rider.z) < 420
      }
      const { x, z } = car.model.position, { type, voice } = car, half = type.length / 2
      const others = cars.filter(o => o !== car && Math.hypot(o.model.position.x - x, o.model.position.z - z) < sight(type, o.type)
        // Of two that block each other, the first one goes. Nobody waits for ever, except behind a bus.
        && !(o.blocker === car && cars.indexOf(car) < cars.indexOf(o)) && !(car.stuck > 6 && o === car.blocker && !boarding(o)))
      const watch = Math.hypot(rider.x - x, rider.z - z) < 40
      const { tow, draft } = type, { ring: slow, open, tempers, chase = open, pass = open } = type.pace
      let cruise = (car.route === ring || car.city ? slow : open) * tempers[cars.indexOf(car) % tempers.length]!, { accel } = type
      if (type.help !== 'none') {
        const { ux, uz } = car.path[0]!, ahead = (rider.x - x) * ux + (rider.z - z) * uz
        const going = pace.x * ux + pace.z * uz, front = ahead < -half - 4
        // Called from behind, it goes past first: the rope is at the back.
        const late = !!tow && !!car.heed && !front && ahead < close && going > tow.waiting - 1 && car.route !== ring
        for (const timer of ['heed', 'after', 'calm'] as const) if (timer !== 'heed' || (!late && !car.halt)) car[timer] = Math.max(0, car[timer] - dt)
        car.idle = pulling || away < close ? 0 : car.idle + dt
        if (tow && pulling) Object.assign(car, { heed: 0, after: tow.after, calm: peace })
        if (tow && car.after) { cruise = tow.towing; accel = tow.accel }
        else if (tow && car.heed) cruise = late ? chase : tow.waiting
        else if (draft && going > 1 && ahead < -half && ahead > -half - draft.within) cruise = Math.min(cruise, draft.speed)
        else if (car.route !== ring) {
          if (ahead > 0 && away > close) cruise = chase
          else if (!car.calm && away < close && !front && going > 1) cruise = pass
          else if (away < close && front && going > 1) car.calm ||= peace
        }
      }
      const edge = car.halting || car.halt ? Math.min(rightmost, car.route.width / 2 - Math.min(2.2, car.route.width / 4) - type.width / 2 - .5) : 0
      const wanted = type.help !== 'none' && !pulling && watch && !car.halt && dodge(car, rider, cruise) || edge
      let gap = Infinity, bend = 0, blocked = false, stop = Infinity, clearance = Infinity
      car.blocker = undefined
      let far = -car.gone
      const from = car.path[0]!
      for (let i = 1; i < car.path.length && far < 32; i++) {
        const p = car.path[i]!, q = car.path[i - 1]!
        far += Math.hypot(p.x - q.x, p.z - q.z)
        if (p.halt) stop = Math.min(stop, far)
        if (far < 14) bend = Math.max(bend, Math.acos(Math.max(-1, Math.min(1, from.ux * p.ux + from.uz * p.uz))))
        if (far < .5) continue
        const px = p.x - p.uz * car.shift, pz = p.z + p.ux * car.shift
        for (const o of others) if (o.body.some(b => Math.hypot(b.x - px, b.z - pz) < type.width / 2 + b.r + beside)) {
          // Closer than the point itself: every point answers for the stretch before it.
          const d = far - stride / 2 - half
          if (d < gap) { gap = d; car.blocker = o; blocked = false }
        }
        const l = far > 0 ? Math.max(0, Math.min(1, ((rider.x - q.x) * (p.x - q.x) + (rider.z - q.z) * (p.z - q.z)) / ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 || 1))) : 1
        // By the time it gets there it may have moved aside.
        const time = Math.max(0, far - half - distance) / Math.max(2, car.speed), side = car.shift + Math.max(-aside * time, Math.min(aside * time, wanted - car.shift))
        if (watch && Math.hypot(rider.x + p.uz * side - q.x - (p.x - q.x) * l, rider.z - p.ux * side - q.z - (p.z - q.z) * l) < type.width / 2 + elbow) {
          const d = far - (1 - l) * Math.hypot(p.x - q.x, p.z - q.z) - half - distance
          if (d > -half - type.width / 2 && d < gap) {
            // Reserve the oncoming bicycle's stopping distance too.
            const closing = Math.max(0, -pace.x * p.ux - pace.z * p.uz)
            gap = d - closing * closing / 14 - closing * .25
            clearance = Math.max(0, d + distance - 1.25)
            blocked = true
            car.blocker = undefined
          }
        }
        if (gap < Infinity) break
      }
      if (car.stuck < 6) gap = Math.min(gap, crossing(car, others))
      car.halting = stop < kerb
      if (stop < .3 && car.speed < 1) {
        car.halt = type.stops
        for (const p of car.path) if (p.halt) { p.halt = false; break }
      } else car.halt = Math.max(0, car.halt - dt)
      const goal = car.halt ? 0 : Math.min(cruise, 14 / Math.max(.2, 2.2 * bend), Math.max(0, (gap - 1.2) * .75), Math.sqrt(2 * gentle * Math.max(0, stop - .1)))
      // Gently on its own account, as hard as it takes for whatever is in the way.
      const before = car.speed, hard = gap < Infinity ? 9 : type.ease
      car.speed += Math.max(-hard * dt, Math.min(accel * dt, goal - car.speed))
      // A rider can enter the lane inside the normal braking distance.
      if (dt > 0 && blocked) car.speed = Math.min(car.speed, clearance / dt, Math.sqrt(16 * Math.max(0, gap)))
      car.waiting = blocked && car.speed < 1 ? car.waiting + dt : 0
      car.stuck = car.speed < .5 && !car.halt ? car.stuck + dt : 0
      if (car.waiting > 3.5) { honk = true; car.waiting = -7 }
      car.gone += car.speed * dt
      extend(car)
      // The longer it is, the less it may turn aside: its ends would sweep the road.
      const slip = Math.min(aside, Math.min(.4, 8 / type.length ** 2) * car.speed) * dt, step = Math.max(-slip, Math.min(slip, wanted - car.shift))
      car.shift += step
      car.lean += ((step ? Math.atan2(step, car.speed * dt) : 0) - car.lean) * (1 - Math.exp(-7 * dt))
      place(car)
      if (voice) {
        voice.x = car.model.position.x
        voice.z = car.model.position.z
      }
      if (car.special) {
        const at = Math.max(0, 1 - away / 55) ** 2
        if (at > engine.near) Object.assign(engine, { near: at, speed: car.speed, effort: Math.max(0, Math.min(1, (car.speed - before) / Math.max(1e-6, dt) / 1.5)), pitch: type.engine ?? 1 })
      }
      if (car.rope && tow) {
        const { rope, model } = car, yaw = model.rotation.y
        rope.mesh.visible = away < 120
        if (rope.mesh.visible && rope.update(dt, tied(car), { x: -Math.sin(yaw), z: -Math.cos(yaw) }, car.speed, pulling ? hand : undefined)) tightened = true
      }
    }
    lamps.front.emissiveIntensity = .15 + 2.2 * night
    lamps.rear.emissiveIntensity = .2 + 1.3 * night
    return honk
  }
  update(0, { x: 0, z: 0 }, 0)
  function dispose() {
    for (const { outfit } of cars) release(outfit)
  }
  // Somebody rang: the closest one with something to offer slows down and answers.
  function hail(rider: Point): Horn | undefined {
    const away = (car: Car) => Math.hypot(car.model.position.x - rider.x, car.model.position.z - rider.z)
    const car = cars.filter(o => o.type.tow && !o.after && away(o) < hearing).sort((a, b) => away(a) - away(b))[0]
    if (!car) return
    car.heed = car.type.tow!.wait
    return car.type.horn
  }
  // The tail with a rope closest to the rider. Whoever holds one keeps being offered the same.
  function anchor(rider: Point, holding = false): Tail | undefined {
    if (!holding || !offered) {
      let least = 14
      offered = undefined
      for (const car of cars) if (car.type.tow) {
        const { x, z } = tied(car), away = Math.hypot(x - rider.x, z - rider.z)
        if (away < least) { least = away; offered = car }
      }
    }
    if (!offered) return
    const { x, z } = tied(offered), { rope, height, rail, trail } = offered.type.tow!
    return { x, z, yaw: Math.PI - offered.model.rotation.y, speed: offered.speed, rope, height, ...(rail ? { rail } : {}), ...(trail ? { trail } : {}) }
  }
  // The tail of the closest box that parts the wind, facing the way its wake runs.
  const lee: { -readonly [K in keyof Tail]: Tail[K] } = { x: 0, z: 0, yaw: 0, speed: 0 }
  function shelter(rider: Point): Tail | undefined {
    let least = 20, best: Car | undefined
    for (const car of cars) if (car.type.draft) {
      const { position: { x, z }, rotation: { y } } = car.model, half = car.type.length / 2
      const tx = x - Math.sin(y) * half, tz = z - Math.cos(y) * half, away = Math.hypot(tx - rider.x, tz - rider.z)
      if (away < least) { least = away; best = car; lee.x = tx; lee.z = tz }
    }
    if (!best) return
    bearing(best, -best.type.length / 2, rear)
    lee.yaw = Math.atan2(rear.x, -rear.z)
    lee.speed = best.speed
    return lee
  }
  return {
    root, cars, update, hail, anchor, shelter, dispose,
    // The engine of the closest special one: how near it sounds, its speed, how hard it works and its pitch.
    engine,
    // What its vehicles let be heard, each from where it is.
    sounds,
    // True on the frame the rope tightens in the rider's hand.
    get tightened() { return tightened },
  }
}
