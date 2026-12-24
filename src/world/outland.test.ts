import { expect, it } from 'vitest'
import { discoveries } from '../data/discoveries'
import { bounds } from './landform'
import { landmarks, station, woods } from './outland'
import { roadAt, routes } from './roads'
import { terrain } from './terrain'

it('keeps buildings, posts and trunks off every road', () => {
  const bodies = [...landmarks, ...woods.map(({ x, z, h }) => ({ x, z, w: 0, d: 0, r: .035 * h }))]
  for (const { x, z, w, d, r } of bodies) {
    for (const [px, pz] of [[x - w, z - d], [x + w, z - d], [x - w, z + d], [x + w, z + d], [x, z]] as const) {
      const hit = roadAt({ x: px, z: pz })
      // The pumps and the shop stand on their own forecourt.
      if (hit && !(hit.route.name === 'station' && Math.hypot(x - station.x, z - station.z) < 9)) expect(hit.distance - hit.route.width / 2 - r, `${hit.route.name} ${px},${pz}`).toBeGreaterThan(0)
    }
  }
})

it('plants woods in the playable area and a belt around it', () => {
  expect(woods.filter(t => !t.far).length).toBeGreaterThan(150)
  expect(woods.some(t => t.far && t.x < bounds.west)).toBe(true)
})

it('lets a bicycle reach every place from one of the roads around it', () => {
  for (const { x, z, radius, name } of discoveries) {
    // Below the corniche the closest road may be up on the wall, out of reach.
    const reached = routes.map(r => {
      const near = [...r.points].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]!
      const end = terrain.resolve(near, { x, z }, .45, 'bike').position
      return Math.hypot(end.x - x, end.z - z)
    })
    expect(Math.min(...reached), name).toBeLessThan(radius)
  }
})
