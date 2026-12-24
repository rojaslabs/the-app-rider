import { Group } from 'three'
import type { Point } from '../core/contracts'
import { carKit, settle } from './cars'
import { fleet, type VehicleType } from './fleet'
import { highways, ring, type Route } from './roads'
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

type Heading = { x: number, z: number, ux: number, uz: number }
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

type Car = {
  type: VehicleType, model: Group, body: { x: number, z: number, r: number }[]
  roams: boolean
  // The way ahead as a line of points three metres apart, how far along it the car is, and where it ends.
  path: Heading[], gone: number, route: Route, s: number, way: number
  speed: number, waiting: number, stuck: number, blocker: Car | undefined
}
const stride = 3, turn = 9
// Room to spare: beside whatever is in the way, beside the rider, and ahead of the bumper for them.
const beside = .1, elbow = 1, distance = 1.9
// How far apart two of them must be to stop minding each other.
const sight = (a: VehicleType, b: VehicleType) => 34 + (a.length + b.length) / 2 - fleet.car.length

// Cars keep to the right, follow each other, give way at junctions and wait behind the rider. Some
// belong to the ring road. The others roam the country around the rider, wherever that is.
export function createTraffic(count = 6, roaming = 0, random = Math.random) {
  const root = new Group(), { build, lamps } = carKit()
  for (const [lamp, colour] of [[lamps.front, '#fff0c4'], [lamps.rear, '#ff2a1c']] as const) lamp.emissive.set(colour)

  function start(car: Car, route: Route, s: number, way: number) {
    Object.assign(car, { route, s, way, path: [onLane(route, s, way)], gone: 0, speed: 8, waiting: 0, stuck: 0, blocker: undefined })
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
  function extend(car: Car) {
    while (car.path.length * stride < 66 + car.gone) {
      const { route, s, way } = car, next = s + way * stride
      const passes = (at: number) => { const ahead = way * (at - s), d = route.closed ? (ahead % route.length + route.length) % route.length : ahead; return d > turn && d <= turn + stride }
      const exit = car.roams && gates.find(g => g.host === route && passes(g.at))
      if (exit && random() < .45) {
        join(car, exit.guest, exit.end ? exit.guest.length - turn : turn, exit.end ? -1 : 1)
        continue
      }
      if (!route.closed && (next < turn || next > route.length - turn)) {
        const gate = gates.find(g => g.guest === route && g.end === (way > 0 ? 1 : 0))!, side = random() < .5 ? -1 : 1
        join(car, gate.host, gate.at + side * turn, side)
        continue
      }
      car.s = next
      car.path.push(onLane(route, next, way))
    }
  }
  const cars: Car[] = Array.from({ length: count + roaming }, (_, i) => {
    const type: VehicleType = fleet.car, model = build(type, type.colours[i % type.colours.length]!), body = type.circles.map(({ r }) => ({ x: 0, z: 0, r }))
    root.add(model)
    movers.push(...body)
    const car = { type, model, body, roams: i >= count } as Car
    if (i < count) start(car, ring, ring.length * i / count + 20, i % 2 ? 1 : -1)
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
  function place(car: Car) {
    const { path } = car
    while (path.length > 2) {
      const l = Math.hypot(path[1]!.x - path[0]!.x, path[1]!.z - path[0]!.z)
      if (car.gone < l) break
      car.gone -= l
      path.shift()
    }
    const a = path[0]!, b = path[1]!, t = car.gone / (Math.hypot(b.x - a.x, b.z - a.z) || 1)
    const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, ux = a.ux + (b.ux - a.ux) * t, uz = a.uz + (b.uz - a.uz) * t, yaw = Math.atan2(ux, uz)
    settle(car.model, x, z, yaw, car.type.axle)
    car.type.circles.forEach(({ at }, i) => Object.assign(car.body[i]!, { x: x + Math.sin(yaw) * at, z: z + Math.cos(yaw) * at }))
  }

  // Returns true on the frame somebody loses their patience.
  function update(dt: number, rider: Point, night: number) {
    let honk = false
    for (const car of cars) {
      if (car.roams) {
        const { x, z } = car.model.position, away = car.path ? Math.hypot(x - rider.x, z - rider.z) : Infinity
        if (away > 390 || (car.stuck > 9 && away > 120)) {
          appear(car, rider)
          place(car)
        }
        car.model.visible = away < 420
      }
      const { x, z } = car.model.position, { type } = car, half = type.length / 2
      const others = cars.filter(o => o !== car && Math.hypot(o.model.position.x - x, o.model.position.z - z) < sight(type, o.type)
        // Of two that block each other, the first one goes. Nobody waits for ever.
        && !(o.blocker === car && cars.indexOf(car) < cars.indexOf(o)) && !(car.stuck > 6 && o === car.blocker))
      const watch = Math.hypot(rider.x - x, rider.z - z) < 40
      let gap = Infinity, bend = 0, blocked = false
      car.blocker = undefined
      let far = -car.gone
      const from = car.path[0]!
      for (let i = 1; i < car.path.length && far < 32; i++) {
        const p = car.path[i]!, q = car.path[i - 1]!
        far += Math.hypot(p.x - q.x, p.z - q.z)
        if (far < 14) bend = Math.max(bend, Math.acos(Math.max(-1, Math.min(1, from.ux * p.ux + from.uz * p.uz))))
        if (far < .5) continue
        for (const o of others) if (o.body.some(b => Math.hypot(b.x - p.x, b.z - p.z) < type.width / 2 + b.r + beside)) {
          // Closer than the point itself: every point answers for the stretch before it.
          const d = far - stride / 2 - half
          if (d < gap) { gap = d; car.blocker = o; blocked = false }
        }
        const l = far > 0 ? Math.max(0, Math.min(1, ((rider.x - q.x) * (p.x - q.x) + (rider.z - q.z) * (p.z - q.z)) / ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 || 1))) : 1
        if (watch && Math.hypot(rider.x - q.x - (p.x - q.x) * l, rider.z - q.z - (p.z - q.z) * l) < type.width / 2 + elbow) {
          const d = far - (1 - l) * Math.hypot(p.x - q.x, p.z - q.z) - half - distance
          if (d > -half - type.width / 2 && d < gap) { gap = d; blocked = true; car.blocker = undefined }
        }
        if (gap < Infinity) break
      }
      const { pace } = type, cruise = (car.route === ring ? pace.ring : pace.open) * pace.tempers[cars.indexOf(car) % pace.tempers.length]!
      const goal = Math.min(cruise, 14 / Math.max(.2, 2.2 * bend), Math.max(0, (gap - 1.2) * .75))
      car.speed += Math.max(-9 * dt, Math.min(type.accel * dt, goal - car.speed))
      car.waiting = blocked && car.speed < 1 ? car.waiting + dt : 0
      car.stuck = car.speed < .5 ? car.stuck + dt : 0
      if (car.waiting > 3.5) { honk = true; car.waiting = -7 }
      car.gone += car.speed * dt
      extend(car)
      place(car)
    }
    lamps.front.emissiveIntensity = .15 + 2.2 * night
    lamps.rear.emissiveIntensity = .2 + 1.3 * night
    return honk
  }
  update(0, { x: 0, z: 0 }, 0)
  function dispose() {
    for (const { body } of cars) for (const b of body) movers.splice(movers.indexOf(b), 1)
  }
  return { root, cars, update, dispose }
}
