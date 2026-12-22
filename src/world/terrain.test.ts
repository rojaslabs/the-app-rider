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
  const hit = terrain.resolve({ x: 0, z: 24 }, { x: 44, z: 12 }, 0.7, 'bike')
  expect(hit.blocked).toBe(true)
  expect(hit.position.x).toBeCloseTo(4.3)
  expect(hit.position.z).toBeCloseTo(12)
})
