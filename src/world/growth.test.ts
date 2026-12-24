import { expect, it } from 'vitest'
import { trees } from './layout'
import { woods } from './outland'

const spread = (values: number[]) => {
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  return Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length) / mean
}

it('grows in stands and glades instead of on a grid', () => {
  const near = woods.filter(t => !t.far && t.kind !== 'bush')
  const closest = near.map(a => Math.min(...near.filter(b => b !== a).map(b => Math.hypot(a.x - b.x, a.z - b.z))))
  expect(Math.min(...closest)).toBeGreaterThan(.9)
  // A jittered grid stays below .35; clumps with open ground between them go well above.
  expect(spread(closest)).toBeGreaterThan(.45)
})

it('mixes old trees with young ones', () => {
  for (const kind of ['pine', 'aspen'] as const) {
    const heights = woods.filter(t => t.kind === kind).map(t => t.h)
    expect(spread(heights)).toBeGreaterThan(.25)
    expect(Math.max(...heights) / Math.min(...heights)).toBeGreaterThan(3)
  }
  // In town no two gardens hold the same tree, nor trees on whole metres.
  expect(new Set(trees.map(([, , h]) => h.toFixed(2))).size).toBeGreaterThan(trees.length * .8)
  expect(trees.filter(([x, z]) => Number.isInteger(x) || Number.isInteger(z))).toEqual([])
})
