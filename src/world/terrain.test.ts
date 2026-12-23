import { expect, it } from 'vitest'
import { terrain, roads } from './terrain'
import { places } from './places'

it.each(['bike', 'motorbike'] as const)('runs the entire loop and visits both places by %s', vehicle => {
  let from = { x: 0, z: 24 }
  for (const to of [places[0]!.position, { x: 0, z: -24 }, places[1]!.position, ...roads[0]!.points.slice(2)]) {
    expect(terrain.resolve(from, to, 0.8, vehicle).blocked).toBe(false)
    from = to
  }
})
it('reserves the shortcut for bikes', () => {
  const start = { x: 0, z: 6 }, end = { x: 24, z: -24 }
  expect(terrain.surface({ x: 12, z: -9 })).toBe('trail')
  expect(terrain.resolve(start, end, 0.6, 'bike').blocked).toBe(false)
  expect(terrain.resolve(start, end, 0.6, 'motorbike').blocked).toBe(true)
})
it('cannot tunnel across gardens and slides with disc clearance', () => {
  const hit = terrain.resolve({ x: 0, z: 24 }, { x: 44, z: 12 }, 0.7, 'motorbike')
  expect(hit.blocked).toBe(true)
  expect(hit.position.x).toBeCloseTo(4.3)
  expect(hit.position.z).toBeCloseTo(12)
})

it('crosses the meadow in both directions on a bike', () => {
  const street = { x: 0, z: 8 }, meadow = { x: 29, z: 8 }
  expect(terrain.surface(meadow)).toBe('offroad')
  expect(terrain.resolve(street, meadow, .45, 'bike').blocked).toBe(false)
  expect(terrain.resolve(meadow, street, .45, 'bike').blocked).toBe(false)
  expect(terrain.resolve(street, meadow, .45, 'motorbike').blocked).toBe(true)
})

it.each([
  [0, 6, -14, 6], [0, 20, 15, 20], [0, 12, 12, 12], [24, -24, 24, -40],
  [0, 14, -9, 14], [23, 14, 23, 20],
])('blocks a bike from (%i,%i) to (%i,%i)', (x, z, endX, endZ) => {
  const hit = terrain.resolve({ x, z }, { x: endX, z: endZ }, .45, 'bike')
  expect(hit.blocked).toBe(true)
  expect(terrain.resolve(hit.position, hit.position, .45, 'bike').blocked).toBe(false)
})

it('climbs over the bakery ridge and descends to the shore', () => {
  const y = (z: number) => terrain.height({ x: 0, z })
  expect(y(13)).toBeGreaterThan(y(24) + 1)
  expect(y(13)).toBeGreaterThan(y(-24) + 3)
  let maxGrade = 0
  for (let x = -28; x < 72; x++) for (let z = -29; z < 65; z++) {
    const h = terrain.height({ x, z })
    maxGrade = Math.max(maxGrade, Math.hypot(
      terrain.height({ x: x + 1, z }) - h, terrain.height({ x, z: z + 1 }) - h))
  }
  expect(maxGrade).toBeLessThan(.225)
})

it('slides along a fence without crossing it', () => {
  const hit = terrain.resolve({ x: 5, z: 18 }, { x: 9, z: 21 }, .45, 'bike')
  expect(hit.blocked).toBe(true)
  expect(hit.position.x).toBeCloseTo(7 - .16 - .45)
  expect(hit.position.z).toBeCloseTo(21)
})

it('keeps the northern road dry and slopes below the lake beyond it', () => {
  for (let x = -28; x <= 72; x++) {
    expect(terrain.height({ x, z: -29 })).toBeGreaterThan(-.4)
    expect(terrain.height({ x, z: -34 })).toBeLessThan(-.4)
  }
})
