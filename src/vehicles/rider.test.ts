import { Box3, Mesh } from 'three'
import { expect, it } from 'vitest'
import { walking } from './foot'
import { createRider } from './rider'

it('renders the articulated courier immediately with faceted materials', () => {
  const rider = createRider()
  rider.ride(walking(0, 0))
  let parts = 0
  rider.group.traverse(node => {
    if (!(node instanceof Mesh)) return
    parts++
    expect(node.material.flatShading).toBe(true)
    expect(node.material.map).toBeNull()
  })
  expect(parts).toBeGreaterThan(0)
})

it.each([0, .5, 1, 1.5, 2])('keeps a sole grounded throughout gait %f', gait => {
  const rider = createRider()
  for (let i = 0; i < 24; i++) {
    const phase = i * Math.PI / 12
    rider.walk(walking(phase, gait), phase, gait, i / 24)
    const bounds = new Box3().setFromObject(rider.group, true)
    expect(Math.abs(bounds.min.y)).toBeLessThan(.025)
    expect(bounds.max.y).toBeGreaterThan(1.3)
    expect(bounds.max.y).toBeLessThan(2)
  }
})
