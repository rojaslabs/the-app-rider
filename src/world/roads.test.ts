import { expect, it } from 'vitest'
import { height } from './relief'
import { onBridge, ring, roadAt, routes, townRoad } from './roads'
import { terrain } from './terrain'

it('joins every road: from town to the ring and back', () => {
  const joined = (p: { x: number, z: number }, own: unknown) =>
    townRoad(p) <= 5 || routes.some(r => r !== own && r.points.some((a, i) => {
      const b = r.points[i + 1] ?? a
      return Math.hypot((a.x + b.x) / 2 - p.x, (a.z + b.z) / 2 - p.z) < r.width / 2 + 2
    }))
  expect(ring.closed).toBe(true)
  for (const route of routes) {
    if (route.closed) continue
    expect(joined(route.points[0]!, route), route.name + ' start').toBe(true)
    // Some lead to a door or a viewpoint instead of another road.
    if (!route.deadEnd)
      expect(joined(route.points.at(-1)!, route), route.name + ' end').toBe(true)
  }
})

it.each(routes.map(r => [r.name, r] as const))('%s can be ridden end to end without steps or steep ramps', (_, route) => {
  const vehicle = route.surface === 'street' ? 'motorbike' : 'bike'
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1]!, b = route.points[i]!
    expect(terrain.resolve(a, b, .45, vehicle).blocked, `s=${b.s}`).toBe(false)
    expect(Math.abs(height(b) - height(a)) / (b.s - a.s)).toBeLessThan(.3)
    // No sudden lumps between points either.
    for (let k = 1; k <= 6; k++) {
      const at = (t: number) => height({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })
      expect(Math.abs(at(k / 6) - at((k - 1) / 6))).toBeLessThan(.2)
    }
  }
})

it('keeps riders between the railings of the bridge, above the water', () => {
  const middle = ring.points.filter(p => onBridge(p.z)).sort((a, b) => b.y - a.y)[0]!
  expect(middle.y).toBeGreaterThan(4)
  expect(height(middle)).toBeCloseTo(middle.y, 1)
  const jump = terrain.resolve(middle, { x: middle.x, z: middle.z + 9 }, .45, 'bike')
  expect(jump.blocked).toBe(true)
  expect(roadAt(jump.position, 0)?.route).toBe(ring)
  // The front wheel may poke past the edge, but never sinks towards the lake.
  for (const out of [4.5, 4.9, 5.4]) expect(height({ x: middle.x, z: middle.z + out })).toBeGreaterThan(4)
})
