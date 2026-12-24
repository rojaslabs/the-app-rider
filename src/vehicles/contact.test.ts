import { expect, it } from 'vitest'
import { Vector3 } from 'three'
import { Bus } from '../core/bus'
import type { Terrain, Surface } from '../core/contracts'
import { createDriver } from './index'

function ride(grade: number, speed: number, surface: Surface = 'street') {
  const terrain: Terrain = {
    height: p => 4 - p.z * grade + p.x * .12,
    surface: () => surface,
    resolve: (_, position) => ({ position, blocked: false }),
  }
  const driver = createDriver('bike', { x: 0, z: 0, yaw: 0, speed }, new Bus())
  const step = (throttle = 0, brake = false) => driver.step(.05, { throttle, brake, steer: 0 }, terrain)
  return { driver, terrain, step }
}

it('places both tyres on the grade and leans only a little with the cross slope', () => {
  const { driver, terrain, step } = ride(.2, 0, 'offroad')
  step()
  expect(driver.feedback?.surface).toBe('offroad')
  expect(driver.feedback?.grade).toBeCloseTo(.2)
  for (const point of [new Vector3(0,0,.59), new Vector3(0,0,-.59)]) {
    driver.model.localToWorld(point)
    expect(point.y).toBeCloseTo(terrain.height(point), 5)
  }
  const slope = Math.atan(.12)
  expect(Math.abs(driver.model.rotation.z)).toBeGreaterThan(slope * .15)
  expect(Math.abs(driver.model.rotation.z)).toBeLessThan(slope * .5)
})

it('gains speed downhill, brakes to a stop and holds without rolling back', () => {
  const { step } = ride(-.2, 2)
  expect(step().speed).toBeGreaterThan(2)
  for (let i = 0; i < 4; i++) step(0,true)
  expect(step().speed).toBe(0)
  const uphill = ride(.2, .05)
  expect(uphill.step().speed).toBe(0)
  expect(uphill.step().speed).toBe(0)
})

it('climbs a steep meadow under power with slower progress than on level pavement', () => {
  const climb = ride(.2, 0, 'offroad')
  const level = ride(0, 0)
  for (let i = 0; i < 40; i++) {
    climb.step(1)
    level.step(1)
  }
  const speed = climb.step(1).speed
  expect(speed).toBeGreaterThan(1)
  expect(speed).toBeLessThan(level.step(1).speed)
  expect(ride(0, 4, 'offroad').step().speed).toBeLessThan(ride(0, 4, 'trail').step().speed)
})
