import { expect, it } from 'vitest'
import { discoveries } from '../data/discoveries'
import { coast, inland, island, shoreline } from '../data/island'
import { teleports } from '../data/teleports'
import { cityBodies, roadworks } from './islandPlan'
import { groundHeight } from './relief'
import { causeway, cityHosts, roadAt } from './roads'
import { terrain } from './terrain'

it('connects the bridge to the clock tower in both directions, including the full width of the exit', () => {
  const [start] = causeway.points
  for (const x of [island.x - 4.3, island.x, island.x + 4.3]) {
    const bridge = { x, z: start!.z }, arrival = { x, z: -324 }
    expect(terrain.resolve(bridge, arrival, .45).blocked).toBe(false)
    expect(terrain.resolve(arrival, bridge, .45).blocked).toBe(false)
    for (let z = -66; z >= -324; z--) {
      const p = { x, z }
      expect(terrain.wade!(p)).toBe(0)
      expect(terrain.surface(p)).toBe('street')
      expect(Math.abs(terrain.height(p) - terrain.height({ x, z: z - 1 }))).toBeLessThan(.15)
    }
  }
  expect(terrain.floor!({ x: 22, z: -99 }).floor).toBe('bridge')
  expect(terrain.floor!({ x: 22, z: -200 }).floor).toBe('asphalt')
})

it('keeps the causeway between its rails and the island surrounded by water', () => {
  for (const z of [-90, -110]) for (const side of [-1, 1]) {
    const edge = terrain.resolve({ x: 22, z }, { x: 22 + side * 15, z }, .45)
    expect(edge.blocked).toBe(true)
    expect(Math.abs(edge.position.x - 22)).toBeCloseTo(4.45, 1)
  }
  for (const { x, z } of shoreline) expect(inland(x, z)).toBeCloseTo(0)
  for (const a of [0, Math.PI, Math.PI * 1.5]) {
    const edge = terrain.resolve(coast(a, 9), coast(a, -12), .45)
    expect(edge.blocked).toBe(true)
    expect(terrain.wade!(edge.position)).toBeLessThan(.43)
  }
})

it('keeps the two sides of the railing separate where the bridge crosses the beach', () => {
  for (const side of [-1, 1]) for (const z of [-125, -132, -145]) {
    const deck = { x: island.x, z }, beach = { x: island.x + side * 6, z }
    const out = terrain.resolve(deck, beach, .45), back = terrain.resolve(beach, deck, .45)
    expect(out.blocked && back.blocked).toBe(true)
    expect(Math.abs(out.position.x - island.x)).toBeLessThan(causeway.width / 2)
    expect(Math.abs(back.position.x - island.x)).toBeGreaterThan(causeway.width / 2)
    expect(terrain.height(beach)).toBeCloseTo(groundHeight(beach))
  }
})

it('keeps the promenade on level ground and leaves the whole road clear of buildings and furniture', () => {
  for (const p of cityHosts[0]!.points) expect(inland(p.x, p.z)).toBeGreaterThan(16)
  for (const { x, z, w, d, r } of cityBodies) for (const dx of [-w, w]) for (const dz of [-d, d]) {
    const hit = roadAt({ x: x + dx, z: z + dz }, r)
    expect(hit, `obstacle at ${x},${z}`).toBeUndefined()
  }
})

it('lets the rider visit each new landmark and return to the promenade', () => {
  const stops = [
    ['island', 22, -158], ['fountain', -4, -207], ['bazaar', 100, -213], ['clock', 22, -331], ['islebeach', 184, -250],
  ] as const
  for (const [id, x, z] of stops) {
    const place = discoveries.find(p => p.id === id)!
    const start = id === 'islebeach' ? { x: 126, z: -250 } : { x, z: -176 }, stop = { x, z }
    expect(Math.hypot(place.x - x, place.z - z)).toBeLessThan(place.radius)
    expect(terrain.resolve(start, stop, .45).blocked, id).toBe(false)
    expect(terrain.resolve(stop, start, .45).blocked, id).toBe(false)
    if (id === 'islebeach') expect(terrain.floor!(stop).floor, id).toBe('sand')
    else if (id !== 'island') expect(terrain.floor!(stop).floor, id).toBe('paving')
  }
})

it('gives Playa Brisa a wide sandy slope and gentle shallow water along the eastern shore', () => {
  const archSand = { x: 142, z: -250 }, midSand = { x: 192, z: -250 }, shore = coast(0, 0), shallow = coast(0, -6)
  expect(shore.x).toBeGreaterThan(220)
  expect(terrain.floor!(archSand).floor).toBe('sand')
  expect(terrain.floor!(midSand).floor).toBe('sand')
  expect(terrain.resolve({ x: 126, z: -250 }, shallow, .45).blocked).toBe(false)
  expect(terrain.wade!(shallow)).toBeGreaterThan(.15)
  expect(terrain.wade!(shallow)).toBeLessThan(.4)
})

it('cordons off street roadworks pits while leaving an open lane to ride past each site', () => {
  expect(roadworks).toHaveLength(4)
  for (const site of roadworks) {
    // Pit centre is blocked by its barricade.
    expect(terrain.resolve({ x: site.x, z: site.z }, { x: site.x, z: site.z }, .45).blocked).toBe(true)
    // Opposite lane stays wide open to ride past cleanly.
    const passZ = site.side < 0 ? -248 : -252
    expect(terrain.resolve({ x: site.x - 10, z: passZ }, { x: site.x + 10, z: passZ }, .45).blocked).toBe(false)
  }
})

it('places every teleport showcase destination on clear rideable ground', () => {
  expect(teleports.length).toBeGreaterThanOrEqual(12)
  for (const spot of teleports) {
    const p = { x: spot.x, z: spot.z }
    expect(terrain.resolve(p, p, .45).blocked, spot.id).toBe(false)
    expect(terrain.wade!(p), spot.id).toBeLessThan(.4)
  }
})
