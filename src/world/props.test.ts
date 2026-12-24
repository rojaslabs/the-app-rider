import { expect, it } from 'vitest'
import type { Point } from '../core/contracts'
import { createProps } from './props'

const flat = { height: () => 0, resolve: (_: Point, position: Point) => ({ position, blocked: false }) }

it.each(['cone', 'box', 'ball'] as const)('sends a %s flying, lets it settle and puts it back out of sight', kind => {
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
