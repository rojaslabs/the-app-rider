import { expect, it } from 'vitest'
import { generator } from './growth'
import { createLitter } from './litter'
import { terrain } from './terrain'

const at = (x: number, z: number, speed = 0, yaw = 0) => ({ x, z, yaw, speed, wide: .1 })

it('leaves something to ride through in every corner of the country', () => {
  const kinds = new Set<string>()
  for (const [x, z] of [[300, 300], [-330, 300], [-150, 640], [90, 480], [212, -26], [50, 700], [440, 560], [-60, 20], [180, 60]] as const) {
    const { update, items } = createLitter(terrain, 1, generator(2))
    update(0, at(x, z))
    for (const o of items()) kinds.add(o.kind)
    expect(items().length, `${x},${z}`).toBeGreaterThan(25)
  }
  expect([...kinds].sort()).toEqual(['bloom', 'cap', 'cone', 'leaf', 'puff', 'shell'])
})

it('stirs leaves and bursts flowers under the wheels, and remembers it', () => {
  const { update, items, seeds } = createLitter(terrain, 1, generator(3)), start = { x: 96, z: 500 }
  update(0, at(start.x, start.z))
  const target = items().filter(o => o.kind === 'leaf')[5]!, flower = items().find(o => o.kind === 'puff' || o.kind === 'bloom')!, before = target.p.clone()
  let leaves = 0
  for (let k = -10; k < 10; k++) leaves += update(.02, at(before.x, before.z - k * .1, 6)).leaves
  expect(leaves).toBeGreaterThan(0)
  for (let k = 0; k < 200; k++) update(.03, at(start.x, start.z))
  expect(target.p.distanceTo(before)).toBeGreaterThan(.1)
  expect(target.air).toBe(false)
  expect(Math.abs(target.p.y - terrain.height(target.p))).toBeLessThan(.05)
  for (let k = -5; k < 5; k++) update(.02, at(flower.p.x, flower.p.z - k * .1, 5))
  expect(flower.gone).toBe(true)
  expect(seeds.length).toBeGreaterThan(3)
  const rest = target.p.clone()
  update(.02, at(start.x + 90, start.z))
  update(.02, at(start.x, start.z))
  expect(items()).toContain(target)
  expect(target.p.distanceTo(rest)).toBeLessThan(.01)
  expect(items().some(o => o === flower && !o.gone)).toBe(false)
})
