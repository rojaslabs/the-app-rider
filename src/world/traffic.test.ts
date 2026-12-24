import { afterEach, expect, it } from 'vitest'
import { ring, roadAt } from './roads'
import { movers, terrain } from './terrain'
import { createTraffic } from './traffic'

let traffic: ReturnType<typeof createTraffic>
afterEach(() => traffic.dispose())
const far = { x: 0, z: 10 }

it('drives around the ring on the right-hand side without cars touching', () => {
  traffic = createTraffic()
  const start = traffic.cars.map(car => car.s)
  for (let t = 0; t < 90; t += .1) {
    traffic.update(.1, far, 0)
    for (const { model } of traffic.cars) {
      expect(roadAt(model.position, 0)?.route).toBe(ring)
      for (const other of traffic.cars)
        if (other.model !== model) expect(other.model.position.distanceTo(model.position)).toBeGreaterThan(3)
    }
  }
  expect(traffic.cars.some((car, i) => Math.abs(car.s - start[i]!) > 20)).toBe(true)
})

it('waits behind a rider on the lane, honks and never runs them over', () => {
  traffic = createTraffic(2)
  const car = traffic.cars[1]!
  for (let t = 0; t < 1; t += .05) traffic.update(.05, far, 0)
  // Stand in its way, a little further on.
  const i = ring.points.findIndex(p => p.s > car.s) + 9, a = ring.points[i]!, b = ring.points[i + 1]!
  const l = Math.hypot(b.x - a.x, b.z - a.z)
  const rider = { x: a.x - (b.z - a.z) / l * 2.2, z: a.z + (b.x - a.x) / l * 2.2 }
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
