import { expect, it } from 'vitest'
import { cliffs, lookout } from './landform'
import { panels } from './parapet'
import { groundHeight, height, tooSteep } from './relief'
import { ringLength, ringSpot } from './ringline'
import { ring, routes } from './roads'
import { terrain } from './terrain'

const stretch = Array.from({ length: Math.floor(ringLength / 2) }, (_, i) => i * 2).filter(s => cliffs(s) > .95)

it('raises the ring onto a corniche between a rock wall and a drop', () => {
  expect(stretch.length * 2).toBeGreaterThan(120)
  expect(Math.max(...ring.points.map(p => p.y)) - height({ x: 0, z: 33 })).toBeGreaterThan(14)
  const wall = stretch.map(s => groundHeight(ringSpot(s, 14)) - height(ringSpot(s)))
  const drop = stretch.map(s => height(ringSpot(s)) - groundHeight(ringSpot(s, -34)))
  expect(Math.max(...wall)).toBeGreaterThan(14)
  expect(Math.max(...drop)).toBeGreaterThan(10)
})

it('neither lets a bicycle climb the walls nor fall off the road', () => {
  for (const s of stretch) for (const out of [14, -26]) {
    const from = ringSpot(s)
    // The avenue into town leaves through a grassy bank that can be ridden down.
    if (Math.hypot(from.x + 62, from.z - 33) < 12) continue
    const { position } = terrain.resolve(from, ringSpot(s, out), .45, 'bike')
    expect(Math.abs(height(position) - height(from)), `s=${s} out=${out}`).toBeLessThan(3)
  }
  expect(panels.length).toBeGreaterThan(40)
})

it('slides along the foot of a wall instead of sticking to it', () => {
  const s = stretch[Math.floor(stretch.length / 2)]!, { ux, uz } = ringSpot(s)
  let at = terrain.resolve(ringSpot(s), ringSpot(s, 14), .45, 'bike').position
  const start = at
  for (let i = 0; i < 40; i++) {
    // Mostly along the road, partly into the rock.
    at = terrain.resolve(at, { x: at.x + ux * .12 + uz * .06, z: at.z + uz * .12 - ux * .06 }, .45, 'bike').position
    expect(tooSteep(at)).toBeUndefined()
  }
  expect(Math.hypot(at.x - start.x, at.z - start.z)).toBeGreaterThan(2)
})

it('reaches the lookout, above the road, by the zigzag trail', () => {
  const trail = routes.find(r => r.name === 'lookout')!, end = trail.points.at(-1)!
  expect(terrain.resolve(end, lookout, .45, 'bike').blocked).toBe(false)
  expect(height(lookout) - height(ring.points.reduce((a, b) =>
    Math.hypot(a.x - lookout.x, a.z - lookout.z) < Math.hypot(b.x - lookout.x, b.z - lookout.z) ? a : b))).toBeGreaterThan(8)
})
