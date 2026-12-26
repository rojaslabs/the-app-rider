import { expect, it } from 'vitest'
import { bikePaints, keepsakes, postcards, stamps } from '../data/postcards'
import { createTravelBook, matchPostcard } from './postcards'

function memoryStore() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { data.set(k, v) },
  }
}

it('matches a landmark postcard when looking toward it within range and prioritizes uncollected ones', () => {
  const collected = new Map()
  const day = { night: 0, sunY: .6 }
  // Standing south of the fair looking north (-z) frames the Ferris wheel.
  const hit = matchPostcard(postcards, { x: 254, z: 295 }, { x: 0, z: -1 }, day, collected)
  expect(hit?.id).toBe('fair-wheel')
  // Looking away (+z) does not match.
  const away = matchPostcard(postcards, { x: 254, z: 295 }, { x: 0, z: 1 }, day, collected)
  expect(away).toBeUndefined()
  // Golden hour & night postcards match anywhere when sky conditions are met.
  expect(matchPostcard(postcards, { x: 0, z: 0 }, { x: 0, z: -1 }, { night: 0, sunY: .15 }, collected)?.id).toBe('golden-hour')
  expect(matchPostcard(postcards, { x: 0, z: 0 }, { x: 0, z: -1 }, { night: .85, sunY: -.2 }, collected)?.id).toBe('night-lights')
})

it('persists captured postcards and unlocks route stamps when riding close to a stamp post', () => {
  const store = memoryStore()
  const book = createTravelBook(postcards, stamps, store)
  expect(book.recordPhoto('fair-wheel', 'data:image/jpeg;base64,abc')).toBe(true)
  expect(book.recordPhoto('fair-wheel', 'data:image/jpeg;base64,def')).toBe(false)
  const fairStamp = stamps[0]!
  expect(book.checkStamp({ x: fairStamp.x + 10, z: fairStamp.z })).toBeUndefined()
  expect(book.checkStamp({ x: fairStamp.x + 1, z: fairStamp.z })?.id).toBe(fairStamp.id)
  expect(book.checkStamp({ x: fairStamp.x + 1, z: fairStamp.z })).toBeUndefined()
  // Reloading from the same store restores both postcards and stamps.
  const restored = createTravelBook(postcards, stamps, store, keepsakes, bikePaints)
  expect(restored.photos.get('fair-wheel')?.image).toBe('data:image/jpeg;base64,def')
  expect(restored.stamped.has(fairStamp.id)).toBe(true)
})

it('unlocks keepsakes, bike paints by total memories, and personal jump records', () => {
  const store = memoryStore()
  const book = createTravelBook(postcards, stamps, store, keepsakes, bikePaints)
  expect(book.setPaint('terracotta')).toBeUndefined() // needs 2 memories
  expect(book.checkKeepsake({ x: keepsakes[0]!.x, z: keepsakes[0]!.z })?.id).toBe(keepsakes[0]!.id)
  expect(book.checkStamp({ x: stamps[0]!.x, z: stamps[0]!.z })?.id).toBe(stamps[0]!.id)
  expect(book.score).toBe(2)
  expect(book.setPaint('terracotta')?.id).toBe('terracotta')
  expect(book.recordJump(1.5)).toBe(false)
  expect(book.recordJump(4.3)).toBe(true)
  expect(book.recordJump(4.35)).toBe(false)
  const restored = createTravelBook(postcards, stamps, store, keepsakes, bikePaints)
  expect(restored.paint?.id).toBe('terracotta')
  expect(restored.bestJump).toBe(4.3)
})
