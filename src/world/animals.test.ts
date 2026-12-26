import { expect, it } from 'vitest'
import { createAnimals, herds } from './animals'
import { bodiesAt } from './bodies'
import { lagoonAt, mysticLagoonAt, mysticWood } from './country'
import { speciesGeometry, type CatCoat } from './species'
import { terrain } from './terrain'

const spread = (flock: readonly { x: number, z: number }[], p: { x: number, z: number }) => flock.reduce((sum, o) => sum + Math.hypot(o.x - p.x, o.z - p.z), 0) / flock.length

it('settles every herd on open ground, or on the water', () => {
  for (const { species, x, z } of herds) {
    const inside = bodiesAt({ x, z }).some(b => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w), Math.max(0, Math.abs(z - b.z) - b.d)) < b.r)
    expect(inside, `${species} ${x},${z}`).toBe(false)
    if (species === 'duck') expect(z < -33 || lagoonAt(x, z) < .86 || mysticLagoonAt(x, z) < .86, `${species} ${x},${z}`).toBe(true)
    else expect(z > -27 && lagoonAt(x, z) > .97 && mysticLagoonAt(x, z) > .97 && terrain.wade!({ x, z }) === 0, `${species} ${x},${z}`).toBe(true)
  }
  const woodland = herds.filter(h => mysticWood(h.x, h.z) > .15)
  expect(woodland.some(h => h.species === 'deer')).toBe(true)
  expect(woodland.some(h => h.species === 'rabbit')).toBe(true)
  expect(woodland.some(h => h.species === 'duck')).toBe(true)
  expect(woodland.some(h => h.species === 'frog')).toBe(true)
})

it('makes sheep graze by the fold, run from a bell and come back', () => {
  const { groups, update } = createAnimals(terrain), { flock, herd } = groups[0]!, still = { yaw: 0, speed: 0 }
  const near = { x: herd.x, z: herd.z, ...still }, far = { x: herd.x + 80, z: herd.z, ...still }
  let t = 0
  for (; t < 15; t += .05) update(.05, t, far, false)
  const calm = spread(flock, herd)
  expect(calm).toBeLessThan(13)
  update(.05, t, near, true)
  expect(flock.filter(o => o.scared).length).toBeGreaterThan(8)
  for (const until = t + 1.5; t < until; t += .05) update(.05, t, near, false)
  expect(spread(flock, herd)).toBeGreaterThan(calm + 1.5)
  for (const until = t + 60; t < until; t += .05) update(.05, t, far, false)
  expect(spread(flock, herd)).toBeLessThan(14)
})

it('has horses and dogs run along briefly with a rider, keeping dogs close to home', () => {
  for (const species of ['horse', 'dog'] as const) {
    const { groups, update } = createAnimals(terrain), { flock, herd } = groups.find(o => o.herd.species === species)!
    const rider = { x: herd.x - 5, z: herd.z + 10, yaw: 0, speed: 6 }
    let fastest = 0, closest = Infinity
    for (let t = 0; t < 12; t += .05) {
      rider.z -= rider.speed * .05
      update(.05, t, rider, false)
      fastest = Math.max(fastest, ...flock.map(o => o.speed))
      closest = Math.min(closest, ...flock.map(o => Math.hypot(o.x - rider.x, o.z - rider.z)))
    }
    expect(fastest, species).toBeGreaterThan(4)
    expect(closest, species).toBeGreaterThan(.3)
    if (species === 'dog') expect(Math.hypot(flock[0]!.x - herd.x, flock[0]!.z - herd.z)).toBeLessThan(24)
  }
})

it('keeps five coats of cats: orange, black, grey tabby, calico and tortoiseshell', () => {
  const cats = herds.filter(o => o.species === 'cat')
  expect([...new Set(cats.map(o => o.coat))].sort()).toEqual(['black', 'calico', 'orange', 'tabby', 'tortoise'])
  // Colours really differ from one coat to the next.
  const tones = (coat: CatCoat) => new Set(Array.from({ length: 200 }, (_, i) => { const c = speciesGeometry('cat', coat).getAttribute('color'); return [c.getX(i * 9), c.getY(i * 9), c.getZ(i * 9)].map(v => v.toFixed(2)).join() }))
  expect(tones('black').size).toBeLessThan(tones('calico').size)
})

it('brings a cat closer to whoever keeps still, and lets a dog trot instead of rushing', () => {
  const { groups, update } = createAnimals(terrain), cat = groups.find(o => o.herd.coat === 'tabby')!, dog = groups.find(o => o.herd.species === 'dog')!
  const me = cat.flock[0]!
  me.mood = .9
  const rider = { x: me.x + 5, z: me.z, yaw: 0, speed: 0 }
  for (let t = 0; t < 9; t += .05) update(.05, t, rider, false)
  expect(Math.hypot(me.x - rider.x, me.z - rider.z)).toBeLessThan(2.4)
  update(.05, 9, rider, true)
  expect(me.scared).toBeGreaterThan(0)
  const slow = { x: dog.herd.x - 3, z: dog.herd.z, yaw: 0, speed: 2 }
  let fastest = 0
  for (let t = 0; t < 4; t += .05) { slow.z -= .1; update(.05, t, slow, false); fastest = Math.max(fastest, dog.flock[0]!.speed) }
  expect(fastest).toBeLessThan(3.6)
})
