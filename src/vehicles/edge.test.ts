import { expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import type { Controls, Terrain } from '../core/contracts'
import { createDriver } from './index'

// A long wall across the north: nobody gets past z = -20.
const limit = -20
const wall: Terrain = {
  height: () => 0, surface: () => 'street',
  resolve: (_, to) => to.z < limit ? { position: { x: to.x, z: limit }, blocked: true } : { position: to, blocked: false },
}
const seen: Terrain = {
  ...wall,
  ahead(from, yaw, bend, reach) {
    let { z } = from, way = yaw
    for (let distance = 0; distance < reach; distance += .1) {
      way += bend * .1
      z -= Math.cos(way) * .1
      if (z < limit) return { distance, turn: Math.sin(way) < 0 ? -Math.PI / 2 - way : Math.PI / 2 - way }
    }
  },
}
function run(terrain: Terrain, yaw: number, controls: (z: number) => Partial<Controls> = () => ({}), fps = 60, z = -8) {
  const bus = new Bus(), hit = vi.fn()
  bus.on('collision', hit)
  const driver = createDriver({ x: 0, z, yaw, speed: 7 }, bus)
  let pose = driver.step(0, { throttle: 0, steer: 0, brake: false }, terrain)
  const speeds: number[] = [], skids: number[] = [], noses: number[] = []
  for (let i = 0; i < 3 * fps; i++) {
    pose = driver.step(1 / fps, { throttle: 0, steer: 0, brake: false, ...controls(pose.z) }, terrain)
    speeds.push(pose.speed)
    skids.push(driver.feedback?.skid ?? 0)
    noses.push(-driver.model.rotation.y)
  }
  const drop = Math.max(...speeds.slice(1).map((v, i) => speeds[i]! - v))
  return { pose, hit, speeds, skid: Math.max(...skids), noses, drop }
}

it('skids to a stop beside a wall ahead', () => {
  const { pose, hit, skid, noses, drop } = run(seen, 0)
  expect(hit).not.toHaveBeenCalled()
  expect(skid).toBeGreaterThan(.8)
  expect(pose.speed).toBe(0)
  expect(pose.z).toBeGreaterThan(limit)
  expect(pose.z).toBeLessThan(limit + 1.5)
  // It ends along the wall, without the nose ever snapping back.
  expect(Math.abs(pose.yaw)).toBeGreaterThan(1.1)
  noses.slice(1).forEach((yaw, i) => { expect((yaw - noses[i]!) * Math.sign(pose.yaw)).toBeGreaterThan(-.01) })
  expect(drop).toBeLessThan(.35)
})

it('leaves the stop to the player who steers clear or brakes', () => {
  const steering = run(seen, 0, z => ({ throttle: 1, steer: z < -11 ? 1 : 0 }))
  expect(steering.skid).toBe(0)
  expect(steering.hit).not.toHaveBeenCalled()
  expect(Math.min(...steering.speeds)).toBeGreaterThan(5)
  const braking = run(seen, 0, z => ({ brake: z < -12 }))
  expect(braking.pose.z).toBeGreaterThan(limit + 3)
  expect(braking.pose.yaw).toBe(0)
})

it('runs along a wall it grazes, losing speed with the angle', () => {
  const along = Math.PI / 2, after = (degrees: number, fps = 60) => {
    const { speeds, pose } = run(wall, along - degrees * Math.PI / 180, () => ({ throttle: 1 }), fps, -17)
    expect(pose.z).toBe(limit)
    return { least: Math.min(...speeds), yaw: pose.yaw }
  }
  expect(after(50).least).toBeGreaterThan(2)
  expect(after(50).least).toBeLessThan(after(35).least)
  expect(after(35).least).toBeGreaterThan(4)
  expect(after(35).yaw).toBeCloseTo(along, 1)
  expect(after(50, 20).least).toBeCloseTo(after(50, 120).least, 0)
})

it('still stops dead when nothing warned of the obstacle', () => {
  const { pose, hit } = run(wall, 0, () => ({ throttle: 1 }))
  expect(hit).toHaveBeenCalledTimes(1)
  expect(pose.speed).toBeLessThan(.5)
})

it.each([20, 60])('skids briefly and waits when pedalling into stopped traffic at %i fps', fps => {
  const traffic: Terrain = {
    ...wall,
    ahead(p, _yaw, _bend, reach) {
      const distance = p.z - limit
      if (distance <= reach) return { distance, turn: Math.PI / 2, alive: true }
    },
  }
  const result = run(traffic, 0, () => ({ throttle: 1 }), fps)
  expect(result.hit).not.toHaveBeenCalled()
  expect(result.skid).toBeGreaterThan(.8)
  expect(result.pose.speed).toBe(0)
  expect(result.pose.z - limit).toBeGreaterThan(.45)
  expect(Math.abs(result.pose.yaw)).toBeLessThan(.4)
})
