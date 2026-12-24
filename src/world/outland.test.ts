import { expect, it } from 'vitest'
import { discoveries } from '../data/discoveries'
import { zonesNear } from './zones'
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

it('plants woods around the villa and all over the open country', () => {
  expect(woods.length).toBeGreaterThan(150)
  // Thick forest in the western sierra, scattered groves in the farmland.
  const count = (x: number, z: number) => zonesNear({ x, z }, 90).reduce((sum, o) => sum + o.trees.length, 0)
  expect(count(-330, 300)).toBeGreaterThan(3 * count(300, 300))
  expect(count(300, 300)).toBeGreaterThan(20)
})

it('lets a bicycle reach every place from one of the roads around it', () => {
  // The heart of the maze has to be found: country.test.ts looks for the way.
  for (const { id, x, z, radius, name } of discoveries) {
    if (id === 'maze') continue
    // Below the corniche the closest road may be up on the wall, out of reach.
    const closest = routes.map(r => {
      const away = (p: { x: number, z: number }) => Math.hypot(p.x - x, p.z - z)
      const near = r.points.reduce((best, p) => away(p) < away(best) ? p : best)
      return { near, away: away(near) }
    }).sort((a, b) => a.away - b.away).slice(0, 6)
    const reached = closest.map(({ near }) => {
      const end = terrain.resolve(near, { x, z }, .45, 'bike').position
      return Math.hypot(end.x - x, end.z - z)
    })
    expect(Math.min(...reached), name).toBeLessThan(radius)
  }
})
