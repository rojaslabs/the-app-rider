import { expect, it } from 'vitest'
import { Bus } from '../core/bus'
import type { Terrain } from '../core/contracts'
import { createDriver } from './index'

const flat: Terrain = {
  height: () => 0, surface: () => 'street',
  resolve: (_, position) => ({ position, blocked: false }),
}

it('swings the tail out when braking in a corner and keeps the new direction', () => {
  const stop = (steer: number) => {
    const driver = createDriver('bike', { x: 0, z: 0, yaw: 0, speed: 7 }, new Bus())
    for (let i = 0; i < 20; i++) driver.step(1 / 60, { throttle: 0, steer, brake: false }, flat)
    let widest = 0, skid = 0
    let pose = driver.step(0, { throttle: 0, steer, brake: false }, flat)
    const nose: number[] = []
    for (let i = 0; i < 90; i++) {
      pose = driver.step(1 / 60, { throttle: 0, steer: i < 24 ? steer : 0, brake: true }, flat)
      widest = Math.max(widest, Math.abs(-driver.model.rotation.y - pose.yaw))
      skid = Math.max(skid, driver.feedback?.skid ?? 0)
      nose.push(-driver.model.rotation.y)
    }
    expect(-driver.model.rotation.y).toBeCloseTo(pose.yaw, 2)
    // The nose never snaps back.
    nose.slice(1).forEach((yaw, i) => { expect((yaw - nose[i]!) * Math.sign(steer || 1)).toBeGreaterThan(-.002) })
    return { widest, skid, yaw: pose.yaw }
  }
  const straight = stop(0)
  expect(straight.skid).toBeGreaterThan(.8)
  expect(straight.widest).toBe(0)
  const right = stop(1), left = stop(-1)
  expect(right.widest).toBeGreaterThan(.15)
  expect(right.widest).toBeLessThan(.62)
  expect(left.yaw).toBeCloseTo(-right.yaw)
})
