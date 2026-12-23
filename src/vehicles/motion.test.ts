import { expect, it } from 'vitest'
import { createMotion } from './motion'
import { createDriver } from './index'
import { Bus } from '../core/bus'
import type { Terrain, Vehicle } from '../core/contracts'

const flat: Terrain = {
  height: () => 0, surface: () => 'street',
  resolve: (_, position) => ({ position, blocked: false }),
}

function ride(vehicle: Vehicle, fps: number) {
  const driver = createDriver(vehicle, { x: 0, z: 0, speed: 0, yaw: 0 }, new Bus())
  function frames(count: number, throttle: number, brake = false) {
    const tick = () => driver.step(1 / fps, { throttle, steer: 0, brake }, flat)
    for (let i = 1; i < count; i++) tick()
    return tick()
  }
  return { driver, frames }
}

it.each([20, 60, 144])('one frame of pedalling delivers a single stroke at %i fps', fps => {
  const { frames, driver } = ride('bike', fps)
  frames(1, 1)
  expect(driver.feedback?.effort).toBeGreaterThan(0)
  const coast = frames(fps - 1, 0)
  expect(coast.z).toBeLessThan(-1)
  expect(driver.feedback).toEqual({ effort: 0, braking: false, surface: 'street', grade: 0 })
  const held = ride('bike', fps).frames(fps, 1)
  expect(held.speed).toBeGreaterThan(coast.speed * 2)
  expect(frames(fps, 0, true).speed).toBe(0)
})

it('finishes a half revolution and leaves the cranks still while rolling', () => {
  const motion = createMotion('bike')
  let speed = 0
  function step(throttle: number) {
    const result = motion.advance(.05, speed, { throttle, steer: 0, brake: false }, 'street')
    speed = result.speed
    return result
  }
  const first = step(1)
  expect(step(0).effort).toBeGreaterThan(first.effort)
  for (let i = 0; i < 7; i++) step(0)
  const coast = step(0)
  expect(coast.phase).toBeCloseTo(.6 + Math.PI)
  expect(step(0).phase).toBe(coast.phase)
  expect(coast.distance).toBeGreaterThan(0)
})

it('braking cancels a stroke and suppresses simultaneous acceleration', () => {
  const { frames, driver } = ride('bike', 20)
  frames(1, 1)
  frames(2, 1, true)
  expect(driver.feedback).toEqual({ effort: 0, braking: true, surface: 'street', grade: 0 })
  expect(frames(10, 0).speed).toBe(0)
})

it('builds motor torque progressively and releases it immediately', () => {
  const { frames, driver } = ride('motorbike', 60)
  const initial = frames(12, 1)
  const next = frames(12, 1)
  expect(next.speed).toBeGreaterThan(2 * initial.speed)
  expect(ride('motorbike', 60).frames(24, .5).speed).toBeLessThan(next.speed)
  const coast = frames(6, 0)
  expect(driver.feedback?.effort).toBe(0)
  expect(coast.speed).toBeLessThan(next.speed)
  expect(coast.speed).toBeGreaterThan(next.speed * .9)
  expect(frames(6, 0, true).speed).toBeCloseTo(Math.max(0, coast.speed - 1.6))
})

it.each(['bike', 'motorbike'] as const)('keeps %s travel consistent across frame rates', vehicle => {
  const slow = ride(vehicle, 20).frames(60, 1)
  const fast = ride(vehicle, 144).frames(432, 1)
  expect(Math.abs(slow.z - fast.z)).toBeLessThan(.1)
})

it('reduces bicycle grip and increases rolling resistance on the trail', () => {
  const move = (trail: boolean, throttle: number) =>
    createMotion('bike').advance(.05, 5, { throttle, steer: 1, brake: false }, trail ? 'trail' : 'street')
  expect(move(true, 1).turn).toBeLessThan(move(false, 1).turn)
  expect(move(true, 0).speed).toBeLessThan(move(false, 0).speed)
})
