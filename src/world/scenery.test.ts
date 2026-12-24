import { expect, it } from 'vitest'
import { shopNames } from '../data/shops'
import { homes } from './layout'
import { lakeGulls } from './gulls'
import { landscape } from './landscape'
import { segments } from './terrain'
import { painter } from './palette'
import { Group, InstancedMesh } from 'three'

it('builds solid foliage that can be seen from every side', () => {
  const group = new Group()
  const { brush, finish } = painter(group)
  const draw = brush()
  draw('fir', '#335544', 0, 0, 0, 1, 1, 1)
  draw('aspen', '#ffaa33', 0, 0, 0, 1, 1, 1)
  finish()
  expect(group.children).toHaveLength(2)
  for (const node of group.children) {
    expect(node).toBeInstanceOf(InstancedMesh)
    const { geometry } = node as InstancedMesh
    geometry.computeBoundingBox()
    expect(geometry.boundingBox!.max.z).toBeGreaterThan(.5)
    expect(geometry.boundingBox!.min.z).toBeLessThan(-.5)
  }
})

it('gives each storefront its own sign in the atlas', () => {
  expect(shopNames).toHaveLength(homes.length)
  expect(new Set(shopNames).size).toBe(homes.length)
})

it('keeps grass clear of the sidewalks and gravel trail', () => {
  const tufts: { x: number, z: number }[] = []
  landscape((x = 0, z = 0) => mesh => {
    if (mesh === 'tuft') tufts.push({ x, z })
  })
  expect(tufts.length).toBeGreaterThan(100)
  // One assertion for all: millions of them would take longer than the check itself.
  const misplaced = tufts.filter(point => segments.some(segment =>
    segment.offset(point).distance <= (segment.surface === 'street' ? 6.9 : 2.5)))
  expect(misplaced).toEqual([])
})

it('keeps the flock above the shore and reuses its meshes between frames', () => {
  const { flock, fly } = lakeGulls()
  const first = flock.children[0]!
  const start = first.position.clone()
  for (let t = 1; t <= 40; t++) {
    fly(t)
    for (const bird of flock.children) expect(bird.position.y).toBeGreaterThanOrEqual(7)
  }
  expect(flock.children[0]).toBe(first)
  expect(first.position.equals(start)).toBe(false)
  fly(0)
  expect(first.position.equals(start)).toBe(true)
})
