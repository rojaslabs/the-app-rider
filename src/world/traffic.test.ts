import { Vector3 } from 'three'
import { afterEach, expect, it } from 'vitest'
import { generator } from './growth'
import { offAsphalt } from './junctions'
import { highways, ring, roadAt, roadsNear } from './roads'
import { movers, terrain } from './terrain'
import { createTraffic } from './traffic'
import { fleet, type VehicleId } from './fleet'
import { halts } from './stops/bus'

let traffic: ReturnType<typeof createTraffic>
afterEach(() => traffic.dispose())
const far = { x: 0, z: 10 }

it('drives around the ring on the right-hand side without cars touching', () => {
  traffic = createTraffic()
  const start = traffic.cars.map(car => car.model.position.clone())
  let travelled = 0
  for (let t = 0; t < 90; t += .1) {
    traffic.update(.1, far, 0)
    for (const { model } of traffic.cars) {
      expect(roadAt(model.position, 0)?.route).toBe(ring)
      for (const other of traffic.cars)
        if (other.model !== model) expect(other.model.position.distanceTo(model.position)).toBeGreaterThan(3)
    }
    travelled = Math.max(travelled, ...traffic.cars.map((car, i) => car.model.position.distanceTo(start[i]!)))
  }
  expect(travelled).toBeGreaterThan(60)
})

it('roams the open country around the rider, through every junction, on the asphalt', () => {
  traffic = createTraffic(2, 8, generator(4))
  const rider = { x: 84, z: 312 }, seen = new Set<string>(), streets = new Set([ring, ...highways].map(o => o.name))
  let touching = 0, jumps = 0, worst = -Infinity
  const before = traffic.cars.map(car => car.model.position.clone())
  for (let t = 0; t < 240; t += .1) {
    traffic.update(.1, rider, 0)
    traffic.cars.forEach((car, i) => {
      const { position } = car.model, hit = roadAt(position, 3)
      if (hit) worst = Math.max(worst, hit.distance - hit.route.width / 2)
      expect(hit, `${position.x.toFixed(0)},${position.z.toFixed(0)}`).toBeDefined()
      if (hit && streets.has(hit.route.name)) seen.add(hit.route.name)
      if (position.distanceTo(before[i]!) > 2.5) jumps++
      before[i]!.copy(position)
      for (const other of traffic.cars.slice(i + 1)) if (other.model.position.distanceTo(position) < 1.9) touching++
    })
  }
  expect([...seen].sort()).toEqual(expect.arrayContaining(['circuit', 'plain', 'valley']))
  // Now and then one is sent somewhere else, never while the rider could see it.
  expect(jumps).toBeLessThan(60)
  expect(worst).toBeLessThan(0)
  expect(touching).toBe(0)
})

it('waits behind a rider on the lane, honks and never runs them over', () => {
  traffic = createTraffic(2)
  const car = traffic.cars[1]!
  for (let t = 0; t < 1; t += .05) traffic.update(.05, far, 0)
  // Stand in its way, a little further on.
  const rider = { x: car.path[9]!.x, z: car.path[9]!.z }
  let honks = 0
  for (let t = 0; t < 14; t += .05) {
    honks += Number(traffic.update(.05, rider, 0))
    expect(terrain.resolve(rider, rider, .45).blocked).toBe(false)
  }
  expect(car.speed).toBeLessThan(.3)
  expect(honks).toBeGreaterThan(0)
  const { x, z } = car.model.position
  const hit = terrain.resolve(rider, { x, z }, .45)
  expect(hit.blocked).toBe(true)
  expect(Math.hypot(hit.position.x - x, hit.position.z - z)).toBeGreaterThan(1.3)
})

it('releases its obstacles', () => {
  traffic = createTraffic(2)
  expect(movers).toHaveLength(6)
  traffic.dispose()
  expect(movers).toHaveLength(0)
})

it('keeps the pickup on the circuit for twenty minutes without getting stuck', () => {
  traffic = createTraffic(3, 3, generator(7), ['pickup'])
  const pickup = traffic.cars.find(car => car.type.id === 'pickup')!, circuit = highways[0]!
  // A rider going about the valley, sometimes far from the circuit.
  let onRing = 0, idle = 0, longest = 0, met = 0, near = false, ground = 0, touching = 0
  for (let t = 0; t < 1200; t += .1) {
    const rider = { x: -180 + 210 * Math.sin(t / 97), z: 390 + 330 * Math.cos(t / 131) }
    const before = pickup.model.position.clone()
    traffic.update(.1, rider, 0)
    const { position } = pickup.model, hit = roadAt(position, 3)
    expect([circuit, ring], hit?.route.name).toContain(pickup.route)
    expect(hit && ['circuit', 'ring', 'valley', 'port', 'plain'].includes(hit.route.name)).toBe(true)
    onRing += pickup.route === ring ? .1 : 0
    idle = pickup.speed < .5 ? idle + .1 : 0
    longest = Math.max(longest, idle)
    const moved = position.distanceTo(before)
    if (moved < 3) ground += moved
    const close = position.distanceTo(new Vector3(rider.x, position.y, rider.z)) < 40
    if (close && !near) met++
    near = close
    for (const other of traffic.cars) if (other !== pickup && other.model.position.distanceTo(position) < 2.1) touching++
  }
  expect(longest).toBeLessThan(15)
  expect(ground).toBeGreaterThan(5500)
  expect(onRing).toBeLessThan(150)
  expect(touching).toBe(0)
  expect(met).toBeGreaterThan(3)
}, 60000)

it('crosses the ring and comes back to the circuit, all by itself', () => {
  traffic = createTraffic(0, 0, generator(3), ['pickup'])
  const [pickup] = traffic.cars as [typeof traffic.cars[number]], roads: string[] = []
  // Nobody around: it is never sent anywhere else.
  const rider = () => ({ x: pickup.model.position.x + 150, z: pickup.model.position.z })
  for (let t = 0; t < 1200; t += .1) {
    traffic.update(.1, rider(), 0)
    if (roads[roads.length - 1] !== pickup.route.name) roads.push(pickup.route.name)
    expect(pickup.speed).toBeGreaterThan(1.5)
  }
  expect(roads.length).toBeGreaterThan(4)
  roads.slice(1).forEach((name, i) => { expect(new Set([name, roads[i]])).toEqual(new Set(['circuit', 'ring'])) })
}, 60000)

const ropes = (Object.keys(fleet) as VehicleId[]).filter(id => fleet[id].help === 'rope')
it.each(ropes)('%s: slows down when it hears the bell close by, and only then', id => {
  traffic = createTraffic(0, 0, generator(3), [id])
  // Out west, where the road goes on and on.
  for (let t = 0; t < 3; t += .1) traffic.update(.1, { x: -396, z: 270 }, 0)
  const [pickup] = traffic.cars as [typeof traffic.cars[number]], { pace } = fleet[id], tow = pickup.type.tow!, end = pickup.type.length / 2
  const behind = (d: number) => { const yaw = pickup.model.rotation.y, { x, z } = pickup.model.position; return { x: x - Math.sin(yaw) * d, z: z - Math.cos(yaw) * d } }
  const go = (seconds: number, d: number, hand?: Vector3) => {
    for (let t = 0; t < seconds; t += .05) {
      // Nobody waiting at the bus stops.
      for (const p of pickup.path) p.halt = false
      traffic.update(.05, behind(d), 0, hand)
    }
  }
  go(8, 30)
  expect(pickup.speed).toBeCloseTo(pace.open, 1)
  expect(traffic.hail(behind(30))).toBeUndefined()
  expect(traffic.hail(behind(20))).toBe(pickup.type.horn)
  go(3, 20)
  expect(pickup.speed).toBeCloseTo(tow.waiting, 1)
  go(4.5, 20)
  expect(pickup.speed).toBeCloseTo(tow.waiting, 1)
  go(Math.max(4, .7 + (pace.open - tow.waiting) / pickup.type.accel), 20)
  expect(pickup.speed).toBeCloseTo(pace.open, 1)
  // With somebody on the rope it picks up speed gently, and stays there a moment after they let go.
  const tail = traffic.anchor(behind(end + 1.7))!
  expect(Math.hypot(tail.x - pickup.model.position.x, tail.z - pickup.model.position.z)).toBeCloseTo(end, 0)
  go(1, end + 1.7, new Vector3(tail.x, 1, tail.z))
  expect(pickup.speed).toBeLessThan(pace.open + tow.accel * 1.1)
  go(5, end + 1.7, new Vector3(tail.x, 1, tail.z))
  expect(pickup.speed).toBeCloseTo(tow.towing, 1)
  go(3, end + 2.7)
  expect(pickup.speed).toBeCloseTo(tow.towing, 1)
  go(5, 20)
  expect(pickup.speed).toBeCloseTo(pace.open, 1)
})

it('gets past a slow rider when the other lane is free', () => {
  traffic = createTraffic(0, 0, generator(3), ['pickup'])
  const [pickup] = traffic.cars as [typeof traffic.cars[number]]
  // Climbing at 3 m/s, forty metres ahead on the same lane.
  const line = pickup.path.slice(0, 60).map(({ x, z }) => ({ x, z })), at = (s: number) => { const i = Math.min(line.length - 2, Math.floor(s / 3)), t = s / 3 - i, a = line[i]!, b = line[i + 1]!; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t } }
  let least = Infinity
  for (let t = 0; t < 11; t += .05) {
    const rider = at(20 + 2 * t)
    traffic.update(.05, rider, 0)
    least = Math.min(least, ...pickup.body.map(b => Math.hypot(b.x - rider.x, b.z - rider.z) - b.r))
  }
  // It went by, leaving room, and returned to its lane.
  const { x, z } = pickup.model.position, rider = at(42), { ux, uz } = pickup.path[0]!
  expect((x - rider.x) * ux + (z - rider.z) * uz).toBeGreaterThan(5)
  expect(least).toBeGreaterThan(.6)
  for (let t = 0; t < 3; t += .05) traffic.update(.05, rider, 0)
  expect(Math.abs(pickup.shift)).toBeLessThan(.05)
})

// Going about the whole valley, stopping now and then.
const wander = (t: number) => ({ x: 25 + 400 * Math.sin(t / 97), z: 390 + 370 * Math.cos(t / 131) })

it('sends out another kind each time, never two alike nor more than told', () => {
  traffic = createTraffic(1, 1, generator(5), 2)
  const seen = new Map<string, number>(), special = () => traffic.cars.filter(car => car.special), fixed = 2 * fleet.car.circles.length
  for (let t = 0; t < 900; t += .1) {
    traffic.update(.1, wander(t), 0)
    const out = special(), ids = out.map(car => car.type.id)
    expect(new Set(ids).size).toBe(2)
    for (const id of ids) seen.set(id, (seen.get(id) ?? 0) + .1)
    // Only what is on the road can be bumped into or heard, exactly where it is drawn.
    expect(movers).toHaveLength(fixed + out.reduce((sum, car) => sum + car.type.circles.length, 0))
    expect(traffic.sounds.map(o => o.sound)).toEqual(out.flatMap(car => car.type.voice ?? []))
    for (const { type, body, model: { position: { x, z } } } of out) {
      expect(movers).toEqual(expect.arrayContaining(body))
      expect(Math.max(...body.map(b => Math.hypot(b.x - x, b.z - z)))).toBeLessThan(type.length / 2)
      const voice = type.voice && traffic.sounds.find(o => o.sound === type.voice)
      if (voice) expect(Math.hypot(voice.x - x, voice.z - z)).toBeLessThan(.001)
    }
  }
  expect([...seen.keys()].sort()).toEqual(Object.values(fleet).filter(o => o.share).map(o => o.id).sort())
  for (const [id, time] of seen) expect(time, id).toBeGreaterThan(20)
}, 60000)

const special = (Object.keys(fleet) as VehicleId[]).filter(id => fleet[id].share > 0)
it.each(special)('%s: goes around for twenty minutes on its own roads without getting stuck', id => {
  traffic = createTraffic(2, 4, generator(11), [id])
  const car = traffic.cars.find(o => o.special)!, { pace, routes } = car.type
  let idle = 0, longest = 0, ground = 0, own = 0, met = 0, near = false
  for (let t = 0; t < 1200; t += .1) {
    const rider = wander(t), before = car.model.position.clone()
    traffic.update(.1, rider, 0)
    const moved = car.model.position.distanceTo(before), away = Math.hypot(car.model.position.x - rider.x, car.model.position.z - rider.z)
    idle = car.speed < .5 ? idle + .1 : 0
    longest = Math.max(longest, idle)
    if (moved < 3) ground += moved
    if (routes === 'all' || routes.includes(car.route.name)) own += .1
    if (away < 40 && !near) met++
    near = away < 40
  }
  expect(longest).toBeLessThan(15)
  expect(ground).toBeGreaterThan(1200 * pace.open * .8)
  expect(own).toBeGreaterThan(1000)
  expect(met).toBeGreaterThan(2)
}, 60000)

type Car = ReturnType<typeof createTraffic>['cars'][number]
const length = ({ length }: { length: number }) => length
const long = (Object.keys(fleet) as VehicleId[]).filter(id => length(fleet[id]) > 6)
// The four corners of a vehicle on the ground.
function corners({ type, model: { position: { x, z }, rotation: { y } } }: Car, spare = 0) {
  const ux = Math.sin(y), uz = Math.cos(y), l = type.length / 2 - spare, w = type.width / 2 - spare
  return [[l, w], [l, -w], [-l, -w], [-l, w]].map(([a, b]) => ({ x: x + ux * a! - uz * b!, z: z + uz * a! + ux * b! }))
}
// Two rectangles overlap unless some side of one of them leaves the other one outside.
function overlap(a: Car, b: Car) {
  if (a.model.position.distanceTo(b.model.position) > (a.type.length + b.type.length) / 2 + 2) return false
  const p = corners(a, .04), q = corners(b, .04)
  return ![p, q].some(o => [0, 1].some(i => {
    const nx = o[i + 1]!.z - o[i]!.z, nz = o[i]!.x - o[i + 1]!.x, on = (r: typeof p) => r.map(v => v.x * nx + v.z * nz)
    return Math.max(...on(p)) < Math.min(...on(q)) || Math.max(...on(q)) < Math.min(...on(p))
  }))
}
// Somebody too far behind to matter, and close enough for it not to be sent elsewhere.
const trailing = ({ model: { position: { x, z }, rotation: { y } } }: Car) => ({ x: x - Math.sin(y) * 100, z: z - Math.cos(y) * 100 })

it.each(long)('%s: turns at every junction without sweeping the other lane, and never leaves the asphalt', id => {
  traffic = createTraffic(0, 0, generator(3), [id])
  const [car] = traffic.cars as [Car]
  let turns = 0, before = car.route, worst = 0
  for (let t = 0; t < 1200; t += .1) {
    traffic.update(.1, trailing(car), 0)
    if (car.route !== before) { turns++; before = car.route }
    const ux = Math.sin(car.model.rotation.y), uz = Math.cos(car.model.rotation.y)
    for (const p of corners(car)) {
      expect(offAsphalt(p)).toBeLessThan(.05)
      const near = roadsNear(p).filter(o => (o.route === ring || highways.includes(o.route)) && !o.past)
      // Where two streets are one there are no lanes: everybody has to cross to turn left.
      if (near.length !== 1 || highways.some(o => [o.points[0]!, o.points.at(-1)!].some(tip => Math.hypot(tip.x - p.x, tip.z - p.z) < 8))) continue
      const { route, side, s } = near[0]!, i = Math.min(route.points.length - 2, Math.floor(s / route.points[1]!.s)), a = route.points[i]!, b = route.points[i + 1]!
      worst = Math.max(worst, -side * Math.sign((b.x - a.x) * ux + (b.z - a.z) * uz))
    }
  }
  expect(turns).toBeGreaterThan(3)
  expect(worst).toBeLessThan(0.02)
}, 60000)

it.each(long)('%s: shares the roads for twenty minutes without touching anybody or stopping the traffic', id => {
  traffic = createTraffic(4, 6, generator(17), [id, 'tractor'])
  const car = traffic.cars.find(o => o.type.id === id)!, idle = new Map<Car, number>()
  let touching = 0, longest = 0, ground = 0
  for (let t = 0; t < 1200; t += .1) {
    const { x, z } = car.model.position
    traffic.update(.1, wander(t), 0)
    const moved = Math.hypot(car.model.position.x - x, car.model.position.z - z)
    if (moved < 3) ground += moved
    for (const o of traffic.cars) {
      if (o !== car && overlap(car, o)) touching++
      idle.set(o, o.speed < .5 ? (idle.get(o) ?? 0) + .1 : 0)
      longest = Math.max(longest, idle.get(o)!)
    }
  }
  expect(touching).toBe(0)
  expect(longest).toBeLessThan(20)
  expect(ground).toBeGreaterThan(1200 * fleet[id].pace.open * .55)
}, 90000)

it('halts for six seconds at every stop on its side, by the edge, and goes on', () => {
  traffic = createTraffic(0, 0, generator(8), ['bus'])
  const [bus] = traffic.cars as [Car], visits: { text: string, seconds: number }[] = [], left: number[] = []
  let still = 0, since = Infinity
  for (let t = 0; t < 1200; t += .05) {
    traffic.update(.05, trailing(bus), 0)
    const { x, z } = bus.model.position
    since += .05
    if (bus.speed > 0) {
      if (still > 1) since = 0
      if (still) visits.at(-1)!.seconds = still
      still = 0
      // Once on its way again it does not take long to get up to speed.
      if (since > 9 && since < 9.05) left.push(bus.speed)
      continue
    }
    if (!still) {
      const halt = halts.find(o => o.way === bus.way && Math.hypot(o.x - x, o.z - z) < 6)!
      expect(halt, `${x.toFixed(0)},${z.toFixed(0)}`).toBeDefined()
      const at = roadsNear(bus.model.position).find(o => o.route === halt.route)!
      expect(Math.abs(at.s - halt.s)).toBeLessThan(.4)
      // Out of the way, but still on the road and clear of the shelter.
      const out = corners(bus).map(p => offAsphalt(p))
      expect(Math.max(...out)).toBeLessThan(0)
      expect(Math.max(...out)).toBeGreaterThan(-.6)
      visits.push({ text: halt.text, seconds: 0 })
    }
    still += .05
  }
  expect(visits.length).toBeGreaterThan(15)
  for (const { text, seconds } of visits.slice(0, -1)) expect(Math.abs(seconds - fleet.bus.stops), text).toBeLessThan(.4)
  for (const speed of left) expect(speed).toBeGreaterThan(5)
  // One after another, without skipping any on the way round.
  const line = halts.filter(o => o.way === 1).map(o => o.text)
  visits.slice(1).forEach(({ text }, i) => {
    const step = Math.abs(line.indexOf(text as typeof line[number]) - line.indexOf(visits[i]!.text as typeof line[number]))
    expect([1, line.length - 1, 0]).toContain(step)
  })
}, 60000)

it('the lorry waits for nobody, but slows down for whoever rides in its shelter', () => {
  traffic = createTraffic(0, 0, generator(3), ['truck'])
  for (let t = 0; t < 3; t += .1) traffic.update(.1, { x: -396, z: 270 }, 0)
  const [truck] = traffic.cars as [Car], { pace, draft, length } = fleet.truck
  const behind = (d: number) => { const yaw = truck.model.rotation.y, { x, z } = truck.model.position; return { x: x - Math.sin(yaw) * (length / 2 + d), z: z - Math.cos(yaw) * (length / 2 + d) } }
  const go = (seconds: number, d: number) => { for (let t = 0; t < seconds; t += .05) traffic.update(.05, behind(d), 0) }
  go(9, 30)
  expect(truck.speed).toBeCloseTo(pace.open, 1)
  expect(traffic.shelter(behind(30))).toBeUndefined()
  // Nothing to hold on to, and no answer to the bell.
  expect(traffic.hail(behind(5))).toBeUndefined()
  expect(traffic.anchor(behind(1))).toBeUndefined()
  go(3, 22)
  expect(truck.speed).toBeCloseTo(draft.speed, 1)
  const tail = traffic.shelter(behind(6))!, p = behind(0)
  expect(Math.hypot(tail.x - p.x, tail.z - p.z)).toBeLessThan(.05)
  expect(tail.speed).toBe(truck.speed)
  // It faces the way it goes, as poses do: north is 0 and east is a quarter turn.
  expect(Math.cos(tail.yaw - (Math.PI - truck.model.rotation.y))).toBeGreaterThan(.98)
  go(4, 30)
  expect(truck.speed).toBeCloseTo(pace.open, 1)
})

it('runs yellow taxis across Isla Brisa promenade and avenues without touching or leaving asphalt', () => {
  traffic = createTraffic(0, 0, generator(9), 0, 6)
  expect(traffic.cars).toHaveLength(6)
  expect(traffic.cars.every(c => c.type.id === 'taxi')).toBe(true)
  const islandRider = { x: 22, z: -250 }, seen = new Set<string>(), allowed = new Set(['promenade', 'avenue0', 'avenue1', 'avenue2'])
  let touching = 0, travelled = 0
  for (let t = 0; t < 180; t += .1) {
    const before = traffic.cars.map(c => c.model.position.clone())
    traffic.update(.1, islandRider, 0)
    traffic.cars.forEach((car, i) => {
      const { position } = car.model, hit = roadAt(position, 3)
      expect(hit, `${position.x.toFixed(0)},${position.z.toFixed(0)}`).toBeDefined()
      expect(allowed.has(car.route.name)).toBe(true)
      seen.add(car.route.name)
      travelled += position.distanceTo(before[i]!)
      for (const other of traffic.cars.slice(i + 1)) if (overlap(car, other)) touching++
    })
  }
  expect(touching).toBe(0)
  expect(seen.size).toBeGreaterThanOrEqual(3)
  expect(travelled).toBeGreaterThan(2000)
})

it('stops short when the rider enters the lane inside normal braking distance', () => {
  traffic = createTraffic(2)
  const car = traffic.cars[1]!
  const rider = { x: car.path[2]!.x, z: car.path[2]!.z }
  for (let frame = 0; frame < 80; frame++) {
    traffic.update(.05, rider, 0)
    for (const body of car.body) expect(Math.hypot(body.x - rider.x, body.z - rider.z) - body.r).toBeGreaterThan(1)
  }
  expect(car.speed).toBeLessThan(.1)
})
