import { expect, it } from 'vitest'
import { createMeadow } from './meadow'

it('reuses the same grass until crossing a cell and leaves wheel marks only on contact', () => {
  let samples = 0
  const grass = createMeadow({ surface: () => 'offroad', height: () => { samples++; return 3 } })
  const p = { x: 10, z: 8 }
  for (let i = 0; i < 40; i++) grass.update(p, 0, .016, false)
  const roots = grass.mesh.geometry.getAttribute('rootHeight')
  const tracks = grass.mesh.geometry.getAttribute('wheelMark')
  expect(samples).toBeGreaterThan(100)
  expect(samples).toBeLessThanOrEqual(roots.count)
  expect(tracks.array.every(v => v === 0)).toBe(true)
  const before = samples
  grass.update(p, 0, .016, false, .6)
  expect(grass.mesh.geometry.drawRange.count).toBe(12)
  grass.update(p, 0, .016, true)
  expect(grass.mesh.geometry.drawRange.count).toBe(21)
  expect(samples).toBe(before)
  expect(tracks.array.some(v => v !== 0)).toBe(true)
  for (let i = 0; i < roots.count; i++) if (tracks.getZ(i)) {
    expect(Math.abs(roots.getX(i) - p.x)).toBeLessThan(.4)
    expect(Math.abs(roots.getZ(i) - p.z)).toBeLessThan(1)
  }
  grass.update({ x: 11, z: 8 }, 0, .016, true)
  expect(samples - before).toBeLessThanOrEqual(90)
  let furthestAhead = 0
  for (let i = 0; i < roots.count; i++) if (roots.getW(i)) furthestAhead = Math.max(furthestAhead, p.z - roots.getZ(i))
  expect(furthestAhead).toBeGreaterThan(25)
})

it('skips roads, paths and submerged grass', () => {
  const grass = createMeadow({
    surface: p => p.x < 9 ? 'street' : p.z < 8 ? 'trail' : 'offroad',
    wade: () => .2, height: () => { throw Error('unexpected terrain sample') },
  })
  grass.update({ x: 9, z: 8 }, 0, .016, true)
  expect(grass.mesh.geometry.getAttribute('wheelMark').array.every(v => !v)).toBe(true)
})
