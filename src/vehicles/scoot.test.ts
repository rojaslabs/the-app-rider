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

it('steps with one foot on the inside of a static turn and switches feet smoothly when reversing direction', () => {
  const pivot = createPivot()
  let rightSteps = 0, prevLift = 0
  // Turn right: swaps smoothly onto the right foot (+1) and steps repeatedly.
  for (let i = 0; i < 120; i++) {
    pivot.step(1 / 60, true, 2.45, 1)
    if (prevLift === 0 && pivot.pose.lift > 0) rightSteps++
    prevLift = pivot.pose.lift
  }
  expect(pivot.side).toBe(1)
  expect(pivot.weights[1]).toBeGreaterThan(.95)
  expect(pivot.weights[0]).toBeLessThan(.05)
  expect(rightSteps).toBeGreaterThanOrEqual(2)

  // Turn left: switches smoothly to the left foot (-1) and steps on that side instead.
  let leftSteps = 0
  prevLift = 0
  for (let i = 0; i < 120; i++) {
    pivot.step(1 / 60, true, -2.45, -1)
    if (prevLift === 0 && pivot.pose.lift > 0) leftSteps++
    prevLift = pivot.pose.lift
  }
  expect(pivot.side).toBe(-1)
  expect(pivot.weights[0]).toBeGreaterThan(.95)
  expect(pivot.weights[1]).toBeLessThan(.05)
  expect(leftSteps).toBeGreaterThanOrEqual(2)

  // Releasing steering settles the planted foot back to neutral on the same side.
  for (let i = 0; i < 90; i++) pivot.step(1 / 60, false, 0, -1)
  expect(pivot.active).toBeLessThan(.05)
  expect(Math.abs(pivot.pose.offset)).toBeLessThan(.02)
})

it('keeps one shoe on the pedal while pivoting in place, switching planted foot with turn direction', () => {
  const flat: Terrain = {
    height: () => 0, surface: () => 'street',
    resolve: (_, position) => ({ position, blocked: false }),
  }
  const driver = createDriver({ x: 0, z: 0, yaw: 0, speed: 0 }, new Bus())
  const feetLocal = () => {
    driver.model.updateMatrixWorld(true)
    const shoes: Vector3[] = []
    driver.model.traverse(node => {
      if (node.name === 'foot') shoes.push(driver.model.worldToLocal(node.getWorldPosition(new Vector3())))
    })
    // In bicycle space, left is -X and right is +X.
    return shoes.sort((a, b) => a.x - b.x) as [Vector3, Vector3]
  }

  // Turning right: right shoe steps on the ground, left shoe stays up on the pedal.
  let minRightY = Infinity, maxRightY = 0, minLeftY = Infinity
  for (let i = 0; i < 90; i++) {
    driver.step(1 / 60, { throttle: 0, steer: 1, brake: false }, flat)
    if (i < 30) continue
    const [left, right] = feetLocal()
    minRightY = Math.min(minRightY, right.y)
    maxRightY = Math.max(maxRightY, right.y)
    minLeftY = Math.min(minLeftY, left.y)
  }
  expect(minRightY).toBeLessThan(.11)
  expect(maxRightY - minRightY).toBeGreaterThan(.04)
  expect(minLeftY).toBeGreaterThan(.22)

  // Turning left: swaps to the left shoe on the ground and lifts the right shoe back onto the pedal.
  let minLeftGroundY = Infinity, maxLeftGroundY = 0, minRightPedalY = Infinity
  for (let i = 0; i < 90; i++) {
    driver.step(1 / 60, { throttle: 0, steer: -1, brake: false }, flat)
    if (i < 30) continue
    const [left, right] = feetLocal()
    minLeftGroundY = Math.min(minLeftGroundY, left.y)
    maxLeftGroundY = Math.max(maxLeftGroundY, left.y)
    minRightPedalY = Math.min(minRightPedalY, right.y)
  }
  expect(minLeftGroundY).toBeLessThan(.11)
  expect(maxLeftGroundY - minLeftGroundY).toBeGreaterThan(.04)
  expect(minRightPedalY).toBeGreaterThan(.22)
})
