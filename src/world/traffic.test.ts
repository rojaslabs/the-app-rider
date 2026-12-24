import { Vector3 } from 'three'
import { afterEach, expect, it } from 'vitest'
import { generator } from './growth'
import { highways, ring, roadAt } from './roads'
import { movers, terrain } from './terrain'
import { createTraffic } from './traffic'
import { fleet } from './fleet'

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
  traffic = createTraffic(3, 3, generator(7), 1)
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
}, 20000)

it('crosses the ring and comes back to the circuit, all by itself', () => {
  traffic = createTraffic(0, 0, generator(3), 1)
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
}, 20000)

it('slows down when it hears the bell close by, and only then', () => {
  traffic = createTraffic(0, 0, generator(3), 1)
  const [pickup] = traffic.cars as [typeof traffic.cars[number]], { pace, tow } = fleet.pickup
  const behind = (d: number) => { const yaw = pickup.model.rotation.y, { x, z } = pickup.model.position; return { x: x - Math.sin(yaw) * d, z: z - Math.cos(yaw) * d } }
  const go = (seconds: number, d: number, hand?: Vector3) => { for (let t = 0; t < seconds; t += .05) traffic.update(.05, behind(d), 0, hand) }
  go(8, 30)
  expect(pickup.speed).toBeCloseTo(pace.open, 1)
  expect(traffic.hail(behind(30))).toBeUndefined()
  expect(traffic.hail(behind(20))).toBe('toot')
  go(3, 20)
  expect(pickup.speed).toBeCloseTo(tow.waiting, 1)
  go(4.5, 20)
  expect(pickup.speed).toBeCloseTo(tow.waiting, 1)
  go(4, 20)
  expect(pickup.speed).toBeCloseTo(pace.open, 1)
  // With somebody on the rope it picks up speed gently, and stays there a moment after they let go.
  const tail = traffic.anchor(behind(4))!
  expect(Math.hypot(tail.x - pickup.model.position.x, tail.z - pickup.model.position.z)).toBeCloseTo(pickup.type.length / 2, 0)
  go(1, 4, new Vector3(tail.x, 1, tail.z))
  expect(pickup.speed).toBeLessThan(pace.open + tow.accel * 1.1)
  go(5, 4, new Vector3(tail.x, 1, tail.z))
  expect(pickup.speed).toBeCloseTo(tow.towing, 1)
  go(3, 5)
  expect(pickup.speed).toBeCloseTo(tow.towing, 1)
  go(5, 20)
  expect(pickup.speed).toBeCloseTo(pace.open, 1)
})

it('gets past a slow rider when the other lane is free', () => {
  traffic = createTraffic(0, 0, generator(3), 1)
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
