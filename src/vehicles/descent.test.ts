import { expect, it } from 'vitest'
import { Bus } from '../core/bus'
import type { Terrain } from '../core/contracts'
import { createDriver } from './index'

// Coast downhill and record the frame angles and height at 60 fps.
function coast(height: Terrain['height'], surface: 'trail' | 'offroad') {
  const terrain: Terrain = { height, surface: () => surface, resolve: (_, position) => ({ position, blocked: false }) }
  const driver = createDriver('bike', { x: 0, z: 0, yaw: 0, speed: 6 }, new Bus())
  const body = driver.model.getObjectByName('body')!
  return Array.from({ length: 180 }, () => {
    driver.step(1 / 60, { throttle: 0, steer: 0, brake: false }, terrain)
    return { y: driver.model.position.y, bank: driver.model.rotation.z, rock: body.rotation.z }
  })
}
const jolt = (values: number[]) => Math.max(...values.slice(2).map((v, i) => Math.abs(v - 2 * values[i + 1]! + values[i]!)))

it('does not copy every facet of the ground while rolling down a dirt hill', () => {
  // The cross slope flips on each metre, as it does between ground triangles.
  const log = coast(p => .18 * p.z + p.x * (Math.floor(-p.z) % 2 ? .12 : -.06), 'trail')
  expect(jolt(log.map(f => f.bank))).toBeLessThan(.004)
  expect(jolt(log.map(f => f.y))).toBeLessThan(.006)
})

it('steadies the bicycle at speed instead of rocking it all the way down', () => {
  const log = coast(p => .2 * p.z, 'offroad').slice(60)
  expect(Math.max(...log.map(f => Math.abs(f.rock)))).toBeLessThan(.025)
})

it('drops over a steep bank without jumping to the ground below', () => {
  const log = coast(p => p.z > -4 ? 0 : Math.max(-3, (p.z + 4) * 1.1), 'offroad')
  expect(Math.max(...log.slice(1).map((f, i) => Math.abs(f.y - log[i]!.y)))).toBeLessThan(.2)
  expect(log.at(-1)!.y).toBeCloseTo(-3, 1)
})
