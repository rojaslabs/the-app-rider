import { afterEach, expect, it } from 'vitest'
import { generator } from './growth'
import { highways, ring, roadAt } from './roads'
import { movers, terrain } from './terrain'
import { createTraffic } from './traffic'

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
    expect(terrain.resolve(rider, rider, .45, 'bike').blocked).toBe(false)
  }
  expect(car.speed).toBeLessThan(.3)
  expect(honks).toBeGreaterThan(0)
  const { x, z } = car.model.position
  const hit = terrain.resolve(rider, { x, z }, .45, 'bike')
  expect(hit.blocked).toBe(true)
  expect(Math.hypot(hit.position.x - x, hit.position.z - z)).toBeGreaterThan(1.3)
  expect(terrain.resolve(rider, { x, z }, .45, 'motorbike').blocked).toBe(true)
})

it('releases its obstacles', () => {
  traffic = createTraffic(2)
  expect(movers).toHaveLength(6)
  traffic.dispose()
  expect(movers).toHaveLength(0)
})
