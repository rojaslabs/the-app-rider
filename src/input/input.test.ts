import { expect, it } from 'vitest'
import { stick } from './index'

it('filters drift and preserves full analog travel', () => {
  expect(stick(.12)).toBe(0)
  expect(stick(-1)).toBe(-1)
  expect(stick(.575)).toBeCloseTo(.5)
})
