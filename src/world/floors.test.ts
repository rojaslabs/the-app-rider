import { expect, it } from 'vitest'
import { terrain } from './terrain'

it.each([
  ['asphalt', 1, 1], ['paving', 6, 20], ['trail', 25, 20], ['gravel', 12, -9], ['grass', -13, 8], ['forest', -48, 22], ['sand', -13, -27],
  ['wood', 386, -27], ['bridge', -41, -41], ['stone', -30.8, 33], ['water', 1, -34],
])('hears %s at (%d, %d)', (floor, x, z) => {
  expect(terrain.floor!({ x, z }).floor).toBe(floor)
})

it.each([['wheat', 22, 78], ['sunflower', 57, 92], ['lavender', -13, 78], ['vine', 288, 239]])('tells %s from the other crops', (crop, x, z) => {
  expect(terrain.floor!({ x, z })).toEqual({ floor: 'crop', crop })
})

it('knows how deep the water is, and only there', () => {
  expect(terrain.floor!({ x: 1, z: -34 }).depth).toBeCloseTo(terrain.wade!({ x: 1, z: -34 }))
  expect(terrain.floor!({ x: 1, z: 1 }).depth).toBeUndefined()
})
