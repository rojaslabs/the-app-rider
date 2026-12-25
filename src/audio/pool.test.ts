import { expect, it, vi } from 'vitest'
import { createPool } from './pool'

const voice = (loud: number, start = 0, end = 1) => ({ start, end, loud, stop: vi.fn() })
function full() {
  const pool = createPool(24), voices = Array.from({ length: 24 }, (_, i) => voice(.1 + i * .01))
  for (const o of voices) { expect(pool.admit(0, o.start, o.end, o.loud)).toBe(true); pool.add(o) }
  return { pool, voices }
}

it('drops the weakest of 24 to let in something louder', () => {
  const { pool, voices } = full(), loud = voice(.5)
  expect(pool.admit(0, 0, 1, loud.loud)).toBe(true)
  pool.add(loud)
  expect(voices[0]!.stop).toHaveBeenCalledOnce()
  for (const o of voices.slice(1)) expect(o.stop).not.toHaveBeenCalled()
  expect(pool.playing(.5)).toBe(24)
})

it('turns away what is weaker than everything playing', () => {
  const { pool, voices } = full()
  expect(pool.admit(0, 0, 1, .05)).toBe(false)
  for (const o of voices) expect(o.stop).not.toHaveBeenCalled()
})

it('makes room again once they are over', () => {
  const { pool } = full()
  expect(pool.admit(1.1, 1.1, 2, .01)).toBe(true)
  expect(pool.playing(1.2)).toBe(0)
})

it('keeps the surroundings to ten voices, and has them leave as soon as the ride needs theirs', () => {
  const pool = createPool(24, 10), guests = Array.from({ length: 10 }, (_, i) => ({ ...voice(.5 + i * .01), guest: true }))
  for (const o of guests) { expect(pool.admit(0, o.start, o.end, o.loud, true)).toBe(true); pool.add(o) }
  // One more has to be louder than some other of them.
  expect(pool.admit(0, 0, 1, .4, true)).toBe(false)
  const ride = Array.from({ length: 24 }, () => voice(.01))
  for (const o of ride) { expect(pool.admit(0, o.start, o.end, o.loud)).toBe(true); pool.add(o) }
  expect(pool.playing(.5)).toBe(24)
  // However faint, every sound of the ride got in, and all of the others left.
  for (const o of guests) expect(o.stop).toHaveBeenCalledOnce()
  for (const o of ride) expect(o.stop).not.toHaveBeenCalled()
  expect(pool.admit(0, 0, 1, 5, true)).toBe(false)
})

it('never goes past 24 however many are asked for', () => {
  const pool = createPool(24)
  let most = 0
  for (let i = 0; i < 4000; i++) {
    const now = i * .003, start = now + (i % 7) * .02, o = voice((i * 37 % 100) / 100, start, start + .05 + (i % 11) * .06)
    if (pool.admit(now, o.start, o.end, o.loud)) pool.add(o)
    for (const later of [0, .05, .12]) most = Math.max(most, pool.playing(now + later))
  }
  expect(most).toBe(24)
})
