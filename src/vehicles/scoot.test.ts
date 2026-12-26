import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { Bus } from '../core/bus'
import type { Terrain } from '../core/contracts'
import { createDriver } from './index'
import { createMotion } from './motion'
import { createPivot } from './scoot'

const back = { throttle: -1, steer: 0, brake: false }

it('backs up in slow pushes, keeping the planted foot still on the ground', () => {
  const motion = createMotion()
  let speed = 0, travelled = 0, steps = 0
  let last = { spot: 0, down: false }
  for (let i = 0; i < 240; i++) {
    const move = motion.advance(1 / 60, speed, back, 'street')
    speed = move.speed
    travelled += move.distance
    const down = move.scoot.lift === 0
    // Position along the road, positive backwards.
    const spot = move.scoot.offset - travelled
    if (down && last.down) expect(Math.abs(spot - last.spot)).toBeLessThan(.012)
    if (last.down && !down) steps++
    last = { spot, down }
    expect(speed).toBeGreaterThanOrEqual(-1.5)
  }
  expect(travelled).toBeLessThan(-2.5)
  expect(steps).toBeGreaterThan(3)
})

it('returns the foot under the rider after stopping, and still backs up a slope', () => {
  const motion = createMotion()
  let speed = 0, travelled = 0
  const run = (seconds: number, controls: typeof back, grade = 0) => {
    let move = motion.advance(0, speed, controls, 'street', grade)
    for (let i = 0; i < seconds * 60; i++) {
      move = motion.advance(1 / 60, speed, controls, 'street', grade)
      speed = move.speed
      travelled += move.distance
    }
    return move
  }
  run(4, back, -.16)
  expect(travelled).toBeLessThan(-1)
  const rest = run(1, { ...back, throttle: 0, brake: true })
  expect(rest.speed).toBe(0)
  expect(Math.abs(rest.scoot.offset)).toBeLessThan(.03)
  expect(rest.scoot.lift).toBe(0)
})

it('keeps one foot off the pedals while reversing', () => {
  const flat: Terrain = {
    height: () => 0, surface: () => 'street',
    resolve: (_, position) => ({ position, blocked: false }),
  }
  const driver = createDriver({ x: 0, z: 0, yaw: 0, speed: 0 }, new Bus())
  // The lowest shoe is on the ground at some point of every stride.
  let lowest = Infinity
  for (let i = 0; i < 120; i++) {
    driver.step(1 / 60, back, flat)
    if (i < 80) continue
    driver.model.updateMatrixWorld(true)
    driver.model.traverse(node => {
      if (node.name === 'foot')
        lowest = Math.min(lowest, node.getWorldPosition(new Vector3()).y)
    })
  }
  expect(lowest).toBeGreaterThan(.05)
  expect(lowest).toBeLessThan(.11)
})

it('alternates both feet on the ground when pivoting in place, and returns to rest afterwards', () => {
  const pivot = createPivot()
  let leftSteps = 0, rightSteps = 0, bothLifted = false
  let prevL = 0, prevR = 0
  for (let i = 0; i < 120; i++) {
    pivot.step(1 / 60, true, 2.45, 0)
    const [l, r] = pivot.feet
    if (l.lift > .05 && r.lift > .05) bothLifted = true
    if (prevL === 0 && l.lift > 0) leftSteps++
    if (prevR === 0 && r.lift > 0) rightSteps++
    prevL = l.lift
    prevR = r.lift
  }
  expect(bothLifted).toBe(false)
  expect(pivot.active).toBeGreaterThan(.95)
  expect(leftSteps).toBeGreaterThanOrEqual(2)
  expect(rightSteps).toBeGreaterThanOrEqual(2)

  // Releasing steering settles both feet and fades the pivot stance out.
  for (let i = 0; i < 90; i++) pivot.step(1 / 60, false, 0, 0)
  expect(pivot.active).toBeLessThan(.05)
  expect(Math.abs(pivot.feet[0].offset)).toBeLessThan(.02)
  expect(Math.abs(pivot.feet[1].offset)).toBeLessThan(.02)
})

it('puts both shoes down while steering at a standstill and lifts the free foot back to the pedal on release', () => {
  const flat: Terrain = {
    height: () => 0, surface: () => 'street',
    resolve: (_, position) => ({ position, blocked: false }),
  }
  const driver = createDriver({ x: 0, z: 0, yaw: 0, speed: 0 }, new Bus())
  const feetY = () => {
    driver.model.updateMatrixWorld(true)
    const ys: number[] = []
    driver.model.traverse(node => {
      if (node.name === 'foot') ys.push(node.getWorldPosition(new Vector3()).y)
    })
    return ys.sort((a, b) => a - b)
  }
  // At rest without steering: one shoe on the ground, one on the pedal.
  driver.step(1 / 60, { throttle: 0, steer: 0, brake: false }, flat)
  const atRest = feetY()
  expect(atRest[0]).toBeLessThan(.11)
  expect(atRest[1]).toBeGreaterThan(.22)

  // Turning while stationary drops the second foot onto the ground and steps alternately.
  let minSecond = Infinity, maxSecond = 0
  for (let i = 0; i < 90; i++) {
    driver.step(1 / 60, { throttle: 0, steer: 1, brake: false }, flat)
    if (i < 25) continue
    const [, high] = feetY()
    minSecond = Math.min(minSecond, high!)
    maxSecond = Math.max(maxSecond, high!)
  }
  expect(minSecond).toBeLessThan(.12)
  expect(maxSecond - minSecond).toBeGreaterThan(.04)

  // Releasing steer lifts the second shoe back onto its pedal.
  for (let i = 0; i < 90; i++) driver.step(1 / 60, { throttle: 0, steer: 0, brake: false }, flat)
  const settled = feetY()
  expect(settled[0]).toBeLessThan(.11)
  expect(settled[1]).toBeGreaterThan(.22)
})
