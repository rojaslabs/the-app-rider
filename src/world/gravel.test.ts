import { expect, it } from 'vitest'
import { createGravel, type Passer } from './gravel'
import { routes } from './roads'
import { terrain } from './terrain'

const trail = routes.find(r => r.name === 'sierra')!, i = 20, a = trail.points[i]!, b = trail.points[i + 1]!, l = Math.hypot(b.x - a.x, b.z - a.z)
const yaw = Math.atan2(b.x - a.x, a.z - b.z)
const ride = (s: number, speed = 6): Passer => ({ x: a.x + (b.x - a.x) / l * s, z: a.z + (b.z - a.z) / l * s, yaw, speed, skid: 0, onFoot: false })

it('pushes aside the pebbles under the wheels, and leaves them where they stop', () => {
  let seed = 1
  const gravel = createGravel(terrain, 2600, () => (seed = seed * 16807 % 2147483647) / 2147483647)
  gravel.update(0, ride(0))
  const before = new Map(gravel.pebbles().map(o => [o, o.p.clone()]))
  expect(before.size).toBeGreaterThan(200)
  let hit = 0
  for (let s = 0; s < 3; s += .1) hit += gravel.update(1 / 60, ride(s))
  expect(hit).toBeGreaterThan(3)
  for (let k = 0; k < 240; k++) gravel.update(1 / 60, ride(3, 0))
  const moved = [...before].filter(([o, p]) => o.p.distanceTo(p) > .02)
  expect(moved.length).toBeGreaterThan(3)
  expect(moved.length).toBeLessThan(before.size / 4)
  for (const [o] of moved) {
    expect(o.moving).toBe(false)
    expect(Math.abs(o.p.y - terrain.height(o.p))).toBeLessThan(.05)
  }
  // Round the corner and back: still where they were left.
  const [first] = moved[0]!, spot = first.p.clone()
  gravel.update(1 / 60, ride(200, 0))
  gravel.update(1 / 60, ride(0, 0))
  const again = gravel.pebbles().find(o => o === first)
  expect(again?.p.distanceTo(spot)).toBeLessThan(.02)
})

it('leaves everything alone while standing still or far away', () => {
  const gravel = createGravel(terrain)
  gravel.update(0, ride(0))
  const before = gravel.pebbles().map(o => o.p.clone())
  for (let k = 0; k < 30; k++) expect(gravel.update(1 / 60, ride(0, 0))).toBe(0)
  gravel.pebbles().forEach((o, k) => expect(o.p.distanceTo(before[k]!)).toBe(0))
})
