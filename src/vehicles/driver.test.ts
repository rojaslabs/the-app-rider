import { expect, it, vi } from 'vitest'
import type { Mesh, MeshStandardMaterial } from 'three'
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

it('turns the rear light on in the dark, and brighter when braking', () => {
  const driver = createDriver(start, new Bus())
  const shines = () => ((driver.model.getObjectByName('taillight') as Mesh).material as MeshStandardMaterial).emissiveIntensity
  const step = (brake: boolean) => { driver.step(.02, { throttle: 0, steer: 0, brake }, road); return shines() }
  const day = step(false)
  driver.light(1)
  const night = shines()
  expect(night).toBeGreaterThan(day * 4)
  for (let i = 0; i < 40; i++) driver.step(.02, { throttle: 1, steer: 0, brake: false }, road)
  expect(step(true)).toBeGreaterThan(night)
  driver.light(0)
  expect(step(false)).toBe(day)
})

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
  expect(travel(58,0,1).yaw).toBeCloseTo(Math.PI/2,2)
  stopNear('x',24)
  expect(collision).not.toHaveBeenCalled()
  expect(travel(30,-1).x).toBeLessThan(24)
  expect(travel(60,0).speed).toBeLessThan(0)
  expect(travel(260,0).speed).toBe(0)
})

it('rides exactly the same whatever the floor sounds like, and tells what lies under each wheel', () => {
  const asked: number[] = [], heard: Terrain = { ...road, floor: p => { asked.push(p.z); return { floor: p.z > 10 ? 'gravel' : 'wood' } } }
  const plain = createDriver(start, new Bus()), told = createDriver(start, new Bus())
  let apart = false, last = 0
  for (let i = 0; i < 400; i++) {
    const controls = { throttle: i < 260 ? 1 : 0, steer: i > 120 && i < 150 ? .4 : 0, brake: i > 300 }
    expect(told.step(.02, controls, heard)).toEqual(plain.step(.02, controls, road))
    const { floor, travelled = 0, corner = 0, load } = told.feedback!
    expect(load).toBe('normal')
    if (floor!.front.floor === 'wood' && floor!.rear.floor === 'gravel') apart = true
    expect(travelled).toBeGreaterThanOrEqual(last)
    expect(corner).toBeGreaterThanOrEqual(0)
    expect(corner).toBeLessThanOrEqual(1)
    last = travelled
  }
  // The front wheel arrives first.
  expect(apart).toBe(true)
  expect(last).toBeGreaterThan(15)
  expect(plain.feedback!.floor).toBeUndefined()
})
