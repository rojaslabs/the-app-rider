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

it('rewards presses timed to the end of each stroke', () => {
  function cruise(tapping: boolean) {
    const motion = createMotion('bike')
    let speed = 0, left = 0, flow = 0
    for (let i = 0; i < 600; i++) {
      // At 60 fps, press again about 70 ms before the running stroke ends.
      const press = tapping && left <= 0
      if (press) left = Math.round((.39 - .015 * speed) * 60) - (i ? 0 : 4)
      left--
      const throttle = tapping ? Number(press) : 1
      const move = motion.advance(1 / 60, speed, { throttle, steer: 0, brake: false }, 'street')
      speed = move.speed
      flow = move.flow
    }
    return { speed, flow }
  }
  expect(cruise(false)).toEqual({ speed: 7, flow: 0 })
  expect(cruise(true).flow).toBe(3)
  expect(cruise(true).speed).toBeGreaterThan(7.5)
})

it('lets a descent run past pedalling speed and eases back on the flat', () => {
  const motion = createMotion('bike')
  const coast = { throttle: 0, steer: 0, brake: false }
  let speed = 7
  for (let i = 0; i < 100; i++) speed = motion.advance(.05, speed, coast, 'street', -.15).speed
  expect(speed).toBeGreaterThan(8)
  expect(speed).toBeLessThanOrEqual(10)
  const next = motion.advance(.05, speed, coast, 'street').speed
  expect(next).toBeLessThan(speed)
  expect(next).toBeGreaterThan(speed - .2)
})

it('eases into a turn without overshoot and widens it with speed', () => {
  function turn(speed: number) {
    const motion = createMotion('bike')
    const rates: number[] = []
    for (let i = 0; i < 60; i++)
      rates.push(motion.advance(1 / 60, speed, { throttle: 0, steer: 1, brake: false }, 'street').turn * 60)
    return rates
  }
  const fast = turn(7)
  expect(fast[1]).toBeLessThan(fast[59]! * .2)
  expect(fast[36]).toBeGreaterThan(fast[59]! * .9)
  expect(Math.max(...fast)).toBeLessThan(fast[59]! * 1.01)
  // Radius in metres.
  expect(7 / fast[59]!).toBeLessThan(5)
  expect(7 / fast[59]!).toBeGreaterThan(3 / turn(3)[59]! * 2)
})

it('raises the inside pedal while coasting through a corner', () => {
  for (const steer of [-1, 1]) {
    const motion = createMotion('bike')
    let phase = 0
    for (let i = 0; i < 90; i++)
      phase = motion.advance(1 / 60, 5, { throttle: 0, steer, brake: false }, 'street').phase
    expect(Math.cos(phase)).toBeCloseTo(steer, 2)
  }
})
