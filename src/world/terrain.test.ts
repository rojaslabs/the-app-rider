import { expect, it } from 'vitest'
import { terrain, roads } from './terrain'
import { places } from './places'
import { nearWater } from './pools'
import { height } from './relief'
import { roadAt } from './roads'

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
  const steepest = (west: number, east: number, south: number) => {
    let maxGrade = 0
    for (let x = west; x < east; x++) for (let z = -29; z < south; z++) {
      // The brook on the western edge runs in its own small ravine.
      if (nearWater({ x, z }, 9)) continue
      const h = height({ x, z })
      maxGrade = Math.max(maxGrade, Math.hypot(
        height({ x: x + 1, z }) - h, height({ x, z: z + 1 }) - h))
    }
    return maxGrade
  }
  expect(steepest(-14, 47, 38)).toBeLessThan(.225)
  // The avenues leaving town cut deeper banks into the hills.
  expect(steepest(-28, 72, 65)).toBeLessThan(.42)
})

it('lets wheels into the shallows of the lake and the lagoon, up to the hubs', () => {
  const lake = terrain.resolve({ x: 212, z: -24 }, { x: 212, z: -50 }, .45, 'bike').position
  expect(terrain.wade!({ x: 212, z: -30 })).toBe(0)
  expect(terrain.wade!(lake)).toBeGreaterThan(.2)
  expect(terrain.wade!(lake)).toBeLessThan(.5)
  const pond = terrain.resolve({ x: 40, z: 874 }, { x: 10, z: 840 }, .45, 'bike').position
  expect(terrain.wade!(pond)).toBeGreaterThan(.15)
  expect(terrain.wade!(pond)).toBeLessThan(.5)
  // Neither on the bridge nor on the pier, dry above it all.
  expect(terrain.wade!({ x: 386, z: -50 })).toBe(0)
  // And no step where the beach meets the bottom.
  for (let x = -470; x < 510; x += 7) if (!roadAt({ x, z: -29 }, 4)) expect(Math.abs(height({ x, z: -28.5 }) - height({ x, z: -30.5 })), `${x}`).toBeLessThan(1.1)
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

it('sees walls, railings and the shore ahead, but not what a rider can dodge', () => {
  const ahead = terrain.ahead!
  // The lake stops a rider where the water gets deep, a little way out.
  const shore = ahead({ x: 180, z: -28 }, 0, 0, 8, 'bike')!
  expect(shore.distance).toBeGreaterThan(4)
  expect(shore.distance).toBeLessThan(7.6)
  expect(Math.abs(shore.turn)).toBeGreaterThan(1.2)
  // Almost parallel to the water, a small turn is enough.
  expect(Math.abs(ahead({ x: 14, z: -28 }, 1.4, 0, 8, 'bike')!.turn)).toBeLessThan(.3)
  // Curving away in time clears it.
  expect(ahead({ x: 14, z: -20 }, 0, .4, 8, 'bike')).toBeUndefined()
  // Down the middle of a street there is nothing to avoid; a scooter also minds its kerbs.
  expect(ahead({ x: 0, z: 30 }, 0, 0, 8, 'bike')).toBeUndefined()
  expect(ahead({ x: 0, z: 30 }, 0, 0, 8, 'motorbike')).toBeUndefined()
  expect(ahead({ x: 0, z: 10 }, Math.PI / 2, 0, 8, 'motorbike')!.distance).toBeCloseTo(4.55, 1)
})
