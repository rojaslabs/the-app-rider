import { expect, it } from 'vitest'
import type { Point } from '../core/contracts'
import { Vector3 } from 'three'
import { balls, ballShape, type Ball } from './balls'
import { createProps } from './props'

const flat = { height: () => 0, resolve: (_: Point, position: Point) => ({ position, blocked: false }) }

it.each(['cone', 'box', 'crate', 'ball'] as const)('sends a %s flying, lets it settle and puts it back out of sight', kind => {
  const props = createProps(flat, () => .5)
  const item = props.items.find(i => i.kind === kind)!
  const home = item.home.clone()
  const at = (z: number, speed: number) => props.update(1 / 60, { x: home.x - .1, z: home.z + z, yaw: 0, speed })
  expect(at(5, 6)).toBe(0)
  expect(at(.5, 0)).toBe(0)
  expect(at(.8, 6)).toBe(1)
  let highest = 0
  for (let i = 0; i < 900; i++) {
    at(10, 0)
    highest = Math.max(highest, item.p.y)
  }
  expect(highest).toBeGreaterThan(home.y + .2)
  expect(item.moving).toBe(false)
  expect(item.p.distanceTo(home)).toBeGreaterThan(1)
  expect(item.p.y).toBeGreaterThan(.1)
  expect(item.p.y).toBeLessThan(.3)
  at(60, 0)
  expect(item.p.distanceTo(home)).toBe(0)
})

it.each(Object.keys(balls) as Ball[])('has a %s with its own look and weight', sort => {
  const props = createProps(flat, () => .5), item = props.items.find(i => i.sort === sort)!, { radius, long = radius } = balls[sort]
  expect(item.home.y).toBeCloseTo(radius, 5)
  const shape = ballShape(sort)
  shape.computeBoundingBox()
  expect(shape.boundingBox!.max.x).toBeCloseTo(long, 2)
  expect(shape.boundingBox!.max.y).toBeCloseTo(radius, 2)
  props.update(1 / 60, { x: item.home.x, z: item.home.z + .8, yaw: 0, speed: 6 })
  for (let i = 0; i < 1200; i++) props.update(1 / 60, { x: item.home.x, z: item.home.z + 10, yaw: 0, speed: 0 })
  expect(item.moving).toBe(false)
  // Whatever its shape, it ends up touching the ground on its belly.
  expect(item.p.y).toBeCloseTo(radius, 2)
  expect(item.home.z - item.p.z).toBeGreaterThan(3)
})

it('makes the rugby ball jump to a side, unlike the round ones', () => {
  const swerve = (sort: Ball) => {
    const props = createProps(flat, () => .5), item = props.items.find(i => i.sort === sort)!
    item.v.set(0, -4, 0)
    item.q.setFromAxisAngle(new Vector3(0, 0, 1), .7)
    item.moving = true
    for (let i = 0; i < 20; i++) props.update(1 / 60, { x: item.home.x + 9, z: item.home.z, yaw: 0, speed: 0 })
    return Math.hypot(item.p.x - item.home.x, item.p.z - item.home.z)
  }
  expect(swerve('soccer')).toBeLessThan(.02)
  expect(swerve('rugby')).toBeGreaterThan(.15)
})

it('gives the rugby ball bounces of every height, even higher than the one before', () => {
  const tops = (sort: Ball, luck: number) => {
    const props = createProps(flat, () => luck), item = props.items.find(i => i.sort === sort)!, found: number[] = []
    props.update(1 / 60, { x: item.home.x, z: item.home.z + .8, yaw: 0, speed: 9 })
    for (let i = 0, up = item.v.y, top = 0; i < 1200 && item.moving; i++) {
      props.update(1 / 60, { x: item.home.x, z: item.home.z + 10, yaw: 0, speed: 0 })
      top = Math.max(top, item.p.y)
      if (up < 0 && item.v.y > 0) { found.push(top); top = 0 }
      up = item.v.y
    }
    // It never gets carried away.
    expect(item.p.distanceTo(item.home)).toBeLessThan(45)
    return found
  }
  // How much of its height each ball keeps after the first bounce, in several hits.
  const kept = (sort: Ball) => [.1, .3, .5, .7, .9].map(luck => tops(sort, luck)).filter(o => o.length > 1).map(([first, second]) => second! / first!)
  const spread = (list: number[]) => Math.max(...list) - Math.min(...list)
  expect(spread(kept('soccer'))).toBeLessThan(.12)
  expect(spread(kept('rugby'))).toBeGreaterThan(.25)
})
