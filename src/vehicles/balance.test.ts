import { expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import type { Terrain } from '../core/contracts'
import { createBalance } from './balance'
import { createDriver } from './index'
import { createModel } from './model'

const flat: Terrain = {
  height: () => 0, surface: () => 'street',
  resolve: (_, position) => ({ position, blocked: false }),
}

it('plants one foot on the high side and brings it back to the pedal', () => {
  const world = { ...flat, height: ({ x }: { x: number }) => x > .3 ? .14 : 0 }
  const { animate, rider } = createModel(true)
  const balance = createBalance(0)
  function frame(speed: number) {
    const state = balance.step(.05, speed, 0, 'street', 0, .6, 0, 1)
    const pose = animate(.05, speed, 0, .6, { effort: 0, braking: false }, 0, 0, state, world)
    return pose.feet.map(p => rider.group.localToWorld(p.clone()).y)
  }
  const stopped = frame(0)
  expect(stopped[1]).toBeCloseTo(.14 + .079)
  expect(stopped[0]).toBeGreaterThan(.22)
  const lifting = frame(1)
  expect(lifting[1]).toBeGreaterThan(stopped[1]!)
  for (let i = 0; i < 4; i++) frame(1)
  expect(frame(1)[1]).toBeCloseTo(.4 + .15 * Math.cos(.6))
})

it('responds to impact strength, side and corrective steering', () => {
  function reaction(speed: number, direction: number, steer = 0) {
    const balance = createBalance(speed)
    balance.hit(speed, direction)
    const step = () => balance.step(.05, 0, steer, 'street', 0, 0, 0, 0)
    step()
    return step()
  }
  const strong = reaction(6, 1)
  expect(strong.roll).toBeGreaterThan(.25)
  expect(reaction(6, -1).roll).toBeCloseTo(-strong.roll)
  expect(reaction(2, 1).roll).toBeLessThan(strong.roll)
  expect(reaction(6, 1, 1).roll).toBeLessThan(strong.roll)
})

it('makes rough ground influence the trajectory at low speed', () => {
  const ride = (surface: 'street' | 'offroad') => {
    const driver = createDriver('bike', { x: 0, z: 0, yaw: 0, speed: 2 }, new Bus())
    const step = () => driver.step(.02, { steer: 0, throttle: 0, brake: false }, { ...flat, surface: () => surface })
    for (let i = 0; i < 20; i++) step()
    return step()
  }
  expect(ride('street').yaw).toBe(0)
  expect(Math.abs(ride('offroad').yaw)).toBeGreaterThan(.005)
})

it('takes one hit against a wall and recovers without dismounting', () => {
  const wall: Terrain = { ...flat, resolve: from => ({ position: from, blocked: true }) }
  const bus = new Bus()
  const hit = vi.fn()
  bus.on('collision', hit)
  const driver = createDriver('bike', { x: 0, z: 0, yaw: 0, speed: 7 }, bus)
  const step = () => driver.step(.05, { steer: 0, throttle: 1, brake: false }, wall)
  expect(step().speed).toBe(0)
  step()
  const body = driver.model.children[0]!
  expect(Math.abs(body.rotation.z)).toBeGreaterThan(.25)
  for (let i = 0; i < 50; i++) step()
  expect(hit).toHaveBeenCalledTimes(1)
  expect(driver.onFoot).toBe(false)
  expect(Math.abs(body.rotation.z)).toBeCloseTo(.145, 2)
})
