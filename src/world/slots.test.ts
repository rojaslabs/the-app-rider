import { BoxGeometry, InstancedMesh, MeshBasicMaterial } from 'three'
import { expect, it } from 'vitest'
import { createSlots } from './slots'

it('draws no more places than it has to', () => {
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 50), slots = createSlots(mesh), held = new Set<number>()
  let seed = 3
  const luck = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  expect(mesh.count).toBe(0)
  for (let i = 0; i < 4000; i++) {
    if (luck() < (i % 900 < 450 ? .7 : .35)) {
      const index = slots.take()
      if (held.size === 50) { expect(index).toBeUndefined(); continue }
      expect(index).toBeDefined()
      expect(held.has(index!)).toBe(false)
      held.add(index!)
    } else if (held.size) {
      const index = [...held][Math.floor(luck() * held.size)]!
      held.delete(index)
      slots.give(index)
    }
    // Everything in use is drawn, and nothing past the last of them.
    expect(mesh.count).toBe(held.size ? Math.max(...held) + 1 : 0)
  }
  for (const index of held) slots.give(index)
  expect(mesh.count).toBe(0)
})
