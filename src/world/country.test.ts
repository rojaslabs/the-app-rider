import { expect, it } from 'vitest'
import { land, ponds } from './chart'
import { bounds, eaglePeak, lagoon, lagoonAt, mysticLagoon, mysticLagoonAt } from './country'
import { maze, passable, square } from './maze'
import { roadAt, routes } from './roads'
import { sites } from './sites'
import { nameplates, stops } from './stops'
import { terrain } from './terrain'
import { waterAt } from './water'
import { allZones, extent, zone, zoneAt } from './zones'

it('covers about a square kilometre with zones that are always the same', () => {
  expect((bounds.east - bounds.west) * (bounds.south - bounds.north)).toBeGreaterThan(990_000)
  const [i, j] = allZones()[37]!, own = zone(i, j)!
  expect(zone(i, j)).toBe(own)
  expect(zoneAt({ x: own.west + 1, z: own.north + 1 })).toBe(own)
  expect(own.trees.every(o => o.x >= own.west && o.x < own.west + 64 && o.z >= own.north && o.z < own.north + 64)).toBe(true)
  expect(zoneAt({ x: extent.east + 5, z: 100 })).toBeUndefined()
  // The villa was built by hand.
  expect(zoneAt({ x: 22, z: 8 })).toBeUndefined()
})

it('builds every stop off the roads and keeps trees out of it', () => {
  for (const { bodies, x, z, room } of sites) {
    for (const { x, z, w, d, r } of bodies) for (const [px, pz] of [[x - w, z - d], [x + w, z - d], [x - w, z + d], [x + w, z + d], [x, z]] as const) {
      const hit = roadAt({ x: px, z: pz })
      if (hit) expect(hit.distance - hit.route.width / 2 - r, `${hit.route.name} ${px},${pz}`).toBeGreaterThan(0)
    }
    for (const tree of zoneAt({ x, z })?.trees ?? []) expect(Math.hypot(tree.x - x, tree.z - z)).toBeGreaterThan(room)
  }
  expect(stops.length).toBeGreaterThan(7)
  for (const { base } of nameplates) expect(stops.some(o => Math.hypot(o.x - base.x, o.z - base.z) < 24)).toBe(true)
})

it('fills the lagoon up to its shore, shallow enough to cross by bicycle', () => {
  const water = waterAt(lagoon)
  expect(water?.level).toBe(lagoon.level)
  expect(water?.depth).toBeGreaterThan(.2)
  expect(water?.depth).toBeLessThan(.42)
  for (const p of ponds[0]!) expect(lagoonAt(p.x, p.z)).toBeCloseTo(1, 1)
  expect(waterAt({ x: lagoon.x, z: lagoon.z + lagoon.d + 12 })).toBeUndefined()
})

it('hides Bosque Misterioso with giant trees, extra trails, crossable brooks and a deep uncrossable lagoon', () => {
  const water = waterAt(mysticLagoon)
  expect(water?.level).toBe(mysticLagoon.level)
  expect(water?.depth).toBeGreaterThan(2)
  expect(terrain.resolve({ x: -180, z: 242 }, { x: -180, z: 318 }, .45).blocked).toBe(true)
  expect(ponds).toHaveLength(2)
  for (const p of ponds[1]!) expect(mysticLagoonAt(p.x, p.z)).toBeCloseTo(1, 1)
  const brook = waterAt({ x: -136, z: 276 })
  expect(brook?.kind).toBe('stream')
  expect(brook?.depth).toBeLessThan(.3)
  expect(terrain.resolve({ x: -138, z: 268 }, { x: -135, z: 282 }, .45).blocked).toBe(false)
  for (const name of ['mystic', 'mysticwest', 'mysticglade', 'mysticridge']) {
    expect(routes.some(r => r.name === name), name).toBe(true)
  }
  const forestZones = [zoneAt({ x: -150, z: 220 })!, zoneAt({ x: -220, z: 280 })!, zoneAt({ x: -140, z: 320 })!]
  const allTrees = forestZones.flatMap(z => z.trees)
  expect(allTrees.some(t => t.kind === 'giant' && t.h > 18)).toBe(true)
})

it('crowns Pico del Águila as the highest summit on the map, reached by a steep alpine trail', () => {
  const summitY = terrain.height(eaglePeak)
  expect(summitY).toBeGreaterThan(140)
  // Higher than every other point on the road network.
  const otherMax = Math.max(...routes.filter(r => r.name !== 'eagle').flatMap(r => r.points.map(p => p.y)))
  expect(summitY).toBeGreaterThan(otherMax + 40)
  const trail = routes.find(r => r.name === 'eagle')!
  expect(trail.length).toBeGreaterThan(350)
  expect(Math.max(...trail.points.map(p => p.y))).toBeGreaterThan(140)
})

it('connects all seven themed zones and lets a bicycle ride straight through the railway tunnel', () => {
  for (const name of ['canyon', 'springs', 'botanic', 'bikepark', 'oldlight', 'tulips']) {
    expect(routes.some(r => r.name === name), name).toBe(true)
  }
  expect(terrain.resolve({ x: 295, z: 902 }, { x: 330, z: 902 }, .45).blocked).toBe(false)
  expect(terrain.resolve({ x: 314, z: 902 }, { x: 314, z: 897 }, .45).blocked).toBe(true)
})

it('tells crops, forest and meadow apart on the map', () => {
  const wheat = land.tint({ x: 146, z: 262 }), forest = land.tint({ x: -330, z: 300 })
  expect(wheat[0]).toBeGreaterThan(220)
  expect(forest[0]).toBeLessThan(wheat[0])
  expect(routes.find(o => o.name === 'circuit')!.length).toBeGreaterThan(2500)
})

it('has a way through the maze, wide enough for a bicycle', () => {
  const queue = [[0, maze.entrance]] as [number, number][], from = new Map<string, [number, number] | undefined>([[queue[0]!.join(), undefined]])
  for (const [i, j] of queue) for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as [number, number][]) {
    if (!passable(i, j, a, b) || from.has([a, b].join())) continue
    from.set([a, b].join(), [i, j])
    queue.push([a, b])
  }
  expect(from.size).toBe(maze.n ** 2)
  const way: [number, number][] = []
  for (let at: [number, number] | undefined = [3, 3]; at; at = from.get(at.join())) way.unshift(at)
  // Long enough to get lost, and nobody rides straight in.
  expect(way.length).toBeGreaterThan(9)
  let at = { x: maze.x - maze.half - 6, z: square(...way[0]!).z }
  for (const step of way.slice(0, -1)) at = terrain.resolve(at, square(...step), .45).position
  expect(Math.hypot(at.x - maze.x, at.z - maze.z)).toBeLessThan(maze.cell + .1)
  expect(terrain.resolve({ x: maze.x - maze.half - 6, z: maze.z }, maze, .45).blocked).toBe(true)
})

it('lets a rider out to the end of the pier and no further', () => {
  const pier = routes.find(o => o.name === 'pier')!, end = pier.points.at(-1)!
  const out = terrain.resolve({ x: 386, z: -20 }, { x: 386, z: -90 }, .45).position
  expect(out.z).toBeLessThan(end.z + .5)
  expect(out.z).toBeGreaterThan(end.z - pier.width / 2)
  expect(terrain.height({ x: 386, z: -60 })).toBeCloseTo(1.3, 1)
  expect(Math.abs(terrain.resolve({ x: 386, z: -60 }, { x: 400, z: -60 }, .45).position.x - 386)).toBeLessThan(pier.width / 2)
})
