import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { Bus } from '../core/bus'
import type { Terrain } from '../core/contracts'
import { createDriver } from './index'
import { createMotion } from './motion'

const back = { throttle: -1, steer: 0, brake: false }

it('backs up in slow pushes, keeping the planted foot still on the ground', () => {
  const motion = createMotion('bike')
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
  const motion = createMotion('bike')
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
  const driver = createDriver('bike', { x: 0, z: 0, yaw: 0, speed: 0 }, new Bus())
  // The lowest shoe is on the ground at some point of every stride.
  let lowest = Infinity
  for (let i = 0; i < 120; i++) {
    driver.step(1 / 60, back, flat)
    if (i < 80) continue
    driver.model.updateMatrixWorld(true)
    driver.model.traverse(node => {
      if (node.children.length === 3 && node.parent?.parent === driver.model)
        lowest = Math.min(lowest, node.getWorldPosition(new Vector3()).y)
    })
  }
  expect(lowest).toBeGreaterThan(.05)
  expect(lowest).toBeLessThan(.11)
})
