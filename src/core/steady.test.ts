import { expect, it } from 'vitest'
import { createSteady, steady } from './steady'

it('reacts to a missed refresh every six frames', () => {
  const o = createSteady()
  for (let i = 0; i < steady.window; i++) o.frame(i % 6 ? 1000 / 60 : 1000 / 30)
  expect(o.scale).toBeLessThan(1)
})

// A screen of 60 Hz and a card that needs `fixed` milliseconds plus `pixels` more at full sharpness.
function play(cost: (scale: number, second: number) => number, seconds: number) {
  const o = createSteady(), scales: number[] = [], beat = 1000 / 60
  let clock = 0, owed = 0, changes = 0
  while (clock < seconds * 1000) {
    owed += cost(o.scale ** 2, clock / 1000)
    const ms = Math.max(1, Math.ceil(owed / beat - .02)) * beat
    owed = Math.max(0, owed - ms)
    clock += ms
    if (o.frame(ms)) changes++
    scales.push(o.scale)
  }
  return { scales, changes, last: scales.at(-1)! }
}

it('leaves a fast machine at full sharpness', () => {
  const r = play(() => 9, 60)
  expect(r.changes).toBe(0)
  expect(r.last).toBe(1)
})

it('draws fewer pixels until the frames arrive on time', () => {
  const r = play(area => 8 + 12 * area, 20)
  expect(8 + 12 * r.last ** 2).toBeLessThan(1000 / 60)
  expect(r.last).toBeGreaterThan(steady.levels.at(-1)!)
})

it('goes back up after a hard stretch, without flickering between two levels', () => {
  const r = play((area, s) => (s > 10 && s < 30 ? 12 : 6) + 9 * area, 120)
  expect(Math.min(...r.scales)).toBeLessThan(1)
  expect(r.last).toBe(1)
  // At the edge, every failed attempt makes the next one wait for longer.
  expect(play(area => 7.2 + 10 * area, 240).changes).toBeLessThan(16)
})

it('gives the sharpness back when pixels are not what is slow', () => {
  const r = play(() => 27, 24)
  expect(r.last).toBeGreaterThanOrEqual(.88)
})

it('ignores hiccups and the time spent in another tab', () => {
  const o = createSteady()
  let changes = 0
  for (let i = 0; i < 1000; i++) if (o.frame(i % 40 ? 1000 / 60 : i % 200 ? 60 : 4000)) changes++
  expect(changes).toBe(0)
})
