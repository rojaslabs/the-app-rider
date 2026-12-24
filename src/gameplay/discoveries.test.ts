import { expect, it } from 'vitest'
import { discoveries } from '../data/discoveries'
import { createDiscoveries } from './discoveries'

function memory(text?: string) {
  let value = text ?? null
  return { getItem: () => value, setItem: (_: string, next: string) => { value = next } }
}

it('announces every place once and remembers it', () => {
  const store = memory(), journal = createDiscoveries(discoveries, store)
  expect(journal.visit({ x: 0, z: 20 })).toBeUndefined()
  for (const place of discoveries) {
    expect(journal.visit(place)).toBe(place)
    expect(journal.visit(place)).toBeUndefined()
  }
  expect(createDiscoveries(discoveries, store).found.size).toBe(discoveries.length)
})

it('ignores damaged or unknown records', () => {
  expect(createDiscoveries(discoveries, memory('{oops')).found.size).toBe(0)
  expect([...createDiscoveries(discoveries, memory('["mill","atlantis"]')).found]).toEqual(['mill'])
})
