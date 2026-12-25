import { expect, it } from 'vitest'
import { rainMix } from './rain'

it('is not heard while it does not rain, whatever is around', () => {
  const { hz, ...levels } = rainMix({ rain: 0, trees: 1, wood: 1, water: 1 })
  expect(hz).toBeGreaterThan(300)
  for (const level of Object.values(levels)) expect(level).toBe(0)
})

it('changes with what it falls on', () => {
  const field = rainMix({ rain: 1 }), trees = rainMix({ rain: 1, trees: 1 }), deck = rainMix({ rain: 1, wood: 1 }), shore = rainMix({ rain: 1, water: 1 })
  expect([field.leaves, field.wood, field.water]).toEqual([0, 0, 0])
  expect(trees.wash).toBeLessThan(field.wash * .6)
  expect(trees.leaves).toBe(1)
  expect(deck.wood).toBe(1)
  expect(shore.water).toBe(1)
  // Planks over the lake: more of the planks, less of the lake.
  expect(rainMix({ rain: 1, wood: 1, water: 1 }).water).toBeLessThan(.5)
  // Twice the rain, twice of everything.
  expect(rainMix({ rain: .5, trees: 1 }).leaves).toBeCloseTo(trees.leaves / 2, 9)
})
