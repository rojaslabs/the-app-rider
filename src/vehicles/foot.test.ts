import { expect, it } from 'vitest'
import { Bus } from '../core/bus'
import type { Controls, Terrain } from '../core/contracts'
import { createDriver } from './index'

const flat: Terrain = {
  height: () => 0,
  surface: () => 'street',
  resolve: (_, position) => ({ position, blocked: false }),
}

it('stays mounted on a bicycle even when stopped', () => {
  const driver = createDriver('bike', { x: 0, z: 0, yaw: 0, speed: 0 }, new Bus())
  for (let i = 0; i < 60; i++) {
    driver.step(.05, { throttle: 0, steer: 0, brake: false, dismount: i === 0 }, flat)
    expect(driver.onFoot).toBe(false)
    expect(driver.feedback?.foot).toBeUndefined()
  }
})

it('gets off the motorbike, walks, runs and gets back on', () => {
  const driver = createDriver('motorbike', { x: 0, z: 0, yaw: 0, speed: 0 }, new Bus())
  let pose = { x: 0, z: 0, yaw: 0, speed: 0 }
  function step(frames: number, controls: Partial<Controls> = {}) {
    for (let i = 0; i < frames; i++)
      pose = driver.step(.05, { throttle: 0, steer: 0, brake: false, ...controls }, flat)
    return pose
  }
  step(1, { dismount: true })
  step(30)
  expect(driver.onFoot).toBe(true)
  expect(pose.x).toBeCloseTo(-.62)
  const walked = -step(20, { throttle: 1 }).z
  const ran = -step(20, { throttle: 1, run: true }).z - walked
  expect(ran).toBeGreaterThan(walked * 1.8)
  step(1, { dismount: true })
  expect(driver.onFoot).toBe(true)
  expect(driver.feedback?.foot).toBe('away')
  for (let i = 0; i < 200 && pose.z < -.5; i++) step(1, { throttle: -1 })
  step(1, { dismount: true })
  step(120)
  expect(driver.onFoot).toBe(false)
  expect(pose).toMatchObject({ x: 0, z: 0 })
})

it('stays in the saddle while moving fast', () => {
  const driver = createDriver('motorbike', { x: 0, z: 0, yaw: 0, speed: 8 }, new Bus())
  driver.step(.05, { throttle: 0, steer: 0, brake: false, dismount: true }, flat)
  expect(driver.onFoot).toBe(false)
})
