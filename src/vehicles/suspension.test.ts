import { expect, it } from 'vitest'
import { contact } from './contact'
import { createSuspension } from './suspension'
import type { Terrain } from '../core/contracts'

// A 14 cm kerb across the path, north of z = 0.
const kerb: Terrain = {
  height: p => p.z < 0 ? .14 : 0,
  surface: () => 'street',
  resolve: (_, position) => ({ position, blocked: false }),
}

it('rolls a wheel up a kerb instead of snapping to it', () => {
  // Front axle 59 cm ahead of the centre, approaching the step.
  const front = [.9, .7, .65, .55].map(z => contact(kerb, { x: 0, z }, 0, .34).front)
  expect(front[0]).toBe(0)
  expect(front[1]).toBeGreaterThan(.02)
  expect(front[2]).toBeGreaterThan(front[1]!)
  expect(front[2]).toBeLessThan(.14)
  expect(front[3]).toBeCloseTo(.14)
})

it('hops briefly off a drop, lands and lets the rider sink and recover', () => {
  const suspension = createSuspension()
  suspension.step(0, .14, .14)
  const falling = suspension.step(.02, 0, 0)
  expect(falling.height).toBeGreaterThan(.1)
  let pose = falling, deepest = 0
  for (let i = 0; i < 100; i++) {
    pose = suspension.step(.02, 0, 0)
    deepest = Math.min(deepest, pose.sag)
  }
  expect(pose.height).toBeCloseTo(0, 3)
  expect(deepest).toBeLessThan(-.005)
  expect(pose.sag).toBeCloseTo(0, 3)
})

it('dives on the fork under braking and settles once stopped', () => {
  const suspension = createSuspension()
  suspension.step(0, 0, 0)
  let pose = suspension.step(.02, 0, 0, { accel: -16 })
  for (let i = 0; i < 20; i++) pose = suspension.step(.02, 0, 0, { accel: -16 })
  expect(pose.travel[0]).toBeGreaterThan(.015)
  expect(pose.travel[0]).toBeLessThanOrEqual(.06)
  expect(pose.pitch).toBeLessThan(-.01)
  for (let i = 0; i < 60; i++) pose = suspension.step(.02, 0, 0)
  expect(pose.travel[0]).toBeCloseTo(0, 3)
  expect(pose.pitch).toBeCloseTo(0, 3)
})

it('takes a small lump in the fork while the frame moves less than the wheel', () => {
  const suspension = createSuspension()
  suspension.step(0, 0, 0)
  let wheel = 0, frame = 0
  for (let i = 0; i < 12; i++) {
    const lump = .03 * Math.sin(Math.PI * i / 6) * Number(i < 6)
    const pose = suspension.step(1 / 60, lump, 0)
    const front = pose.height + Math.sin(pose.pitch) * .59
    wheel = Math.max(wheel, front + pose.travel[0])
    frame = Math.max(frame, front)
  }
  expect(wheel).toBeGreaterThan(.028)
  expect(frame).toBeLessThan(wheel * .7)
})

it('stays bounded over a kerb at any frame rate', () => {
  for (const fps of [20, 60, 144]) {
    const suspension = createSuspension()
    for (let i = 0; i < fps * 2; i++) {
      const z = 2 - 6 * i / fps
      const ground = contact(kerb, { x: 0, z }, 0, .34)
      const pose = suspension.step(1 / fps, ground.front, ground.rear)
      expect(pose.height).toBeGreaterThan(-.07)
      expect(pose.height).toBeLessThan(.26)
      expect(pose.travel[0]).toBeLessThanOrEqual(.0601)
    }
  }
})

it('floats onto and off the pavement without jolts or a rebound', () => {
  for (const way of [1, -1]) for (const speed of [2, 4, 7]) {
    const suspension = createSuspension()
    const heights: number[] = []
    for (let i = 0; i < 180; i++) {
      const ground = contact(kerb, { x: 0, z: way * (1.5 - speed * i / 60) }, way > 0 ? 0 : Math.PI, .34)
      heights.push(suspension.step(1 / 60, ground.front, ground.rear).height)
    }
    const jolt = heights.slice(2).map((h, i) => Math.abs(h - 2 * heights[i + 1]! + heights[i]!) * 3600)
    expect(Math.max(...jolt)).toBeLessThan(12)
    expect(Math.max(...heights)).toBeLessThan(.18)
    expect(Math.min(...heights)).toBeGreaterThan(-.04)
  }
})
