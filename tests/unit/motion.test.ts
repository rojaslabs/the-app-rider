import { expect, test } from 'vitest'
import { movement } from '../../src/motion'

test('normaliza diagonales y limita pausas a 50 ms', () => {
  const { x, z } = movement(new Set(['KeyW', 'ArrowRight']), 3)
  expect(Math.hypot(x, z)).toBeCloseTo(.2)
  expect(z).toBe(-x)
})

test('las direcciones opuestas se cancelan', () => {
  expect(movement(new Set(['KeyS', 'ArrowUp']), .02)).toEqual({ x: 0, z: 0 })
})
