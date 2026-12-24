import { expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import type { Terrain } from '../core/contracts'
import { createDriver } from './index'

const start = { x: 0, z: 24, yaw: 0, speed: 0 }
const road: Terrain = {
  height: () => 0,
  surface: p => Math.abs(p.x) <= 4 || Math.abs(p.z + 24) <= 4 ? 'street' : 'offroad',
  resolve(from, to) {
    const blocked = this.surface(to) === 'offroad'
    return { position: blocked ? from : to, blocked }
  },
}
function run(terrain: Terrain) {
  const bus = new Bus()
  const collision = vi.fn()
  bus.on('collision', collision)
  const driver = createDriver(start, bus)
  let pose = start
  function travel(frames: number, throttle = 1, steer = 0, brake = false) {
    for (let i = 0; i < frames; i++) pose = driver.step(.02, { throttle, steer, brake }, terrain)
    return pose
  }
  return { travel, collision }
}

it('reaches the bakery, brakes, turns east and reaches the pier', () => {
  const { travel, collision } = run(road), max = 7
  function stopNear(axis: 'x' | 'z', target: number) {
    for (let i = 0; i < 500; i++) {
      const pose = travel(1)
      if (Math.abs(pose[axis] - target) <= max ** 2 / 32 + .25) break
    }
    const stopped = travel(50,0,0,true)
    expect(stopped.speed).toBe(0)
    expect(Math.abs(stopped[axis] - target)).toBeLessThan(.5)
  }
  stopNear('z',6)
  expect(travel(110).speed).toBe(max)
  stopNear('z',-24)
  expect(travel(32,0,1).yaw).toBeCloseTo(Math.PI/2,2)
  stopNear('x',24)
  expect(collision).not.toHaveBeenCalled()
  expect(travel(30,-1).x).toBeLessThan(24)
  expect(travel(60,0).speed).toBeLessThan(0)
  expect(travel(260,0).speed).toBe(0)
})
