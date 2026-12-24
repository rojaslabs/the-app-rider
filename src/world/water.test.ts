import type { InstancedMesh } from 'three'
import { expect, it } from 'vitest'
import { landmarks, woods } from './outland'
import { trees } from './layout'
import { landing, outlets, pools, streams } from './pools'
import { basins, groundHeight, height, lakeLevel, overpass, span } from './relief'
import { ringSpot } from './ringline'
import { ring, routes } from './roads'
import { createSplash, type Wader } from './splash'
import { terrain } from './terrain'
import { courses, waterAt, type Water } from './water'

it('runs downhill without stopping and lands in its pool', () => {
  courses.forEach((course, k) => {
    for (let i = 1; i < course.length; i++) {
      expect(course[i]!.time).toBeGreaterThan(course[i - 1]!.time)
      expect(course[i]!.time - course[i - 1]!.time).toBeLessThan(.5)
    }
    const end = course.at(-1)!, pool = pools[k]
    if (!pool) return
    expect(end.y).toBeCloseTo(basins[k]!.level)
    expect(Math.hypot(end.x - pool.x, end.z - pool.z)).toBeLessThan(pool.r)
  })
})

it('takes every waterfall to the lake', () => {
  const [, , first, second] = courses, sea = first!.at(-1)!, join = second!.at(-1)!
  courses.forEach(course => {
    for (let i = 1; i < course.length; i++) expect(course[i]!.y).toBeLessThanOrEqual(course[i - 1]!.y + 1e-9)
  })
  // The pools drain under the road, a little lower on the other side.
  for (const [k, brook] of [first!, second!].entries()) {
    expect(Math.hypot(brook[0]!.x - outlets[k]!.x, brook[0]!.z - outlets[k]!.z)).toBeLessThan(1.5)
    expect(brook[0]!.y).toBeLessThan(basins[k]!.level)
  }
  expect(sea.y).toBeCloseTo(lakeLevel, 1)
  expect(sea.z).toBeLessThan(-29)
  // The second brook ends inside the first one, at its level.
  const meeting = [...first!].sort((a, b) => Math.hypot(a.x - join.x, a.z - join.z) - Math.hypot(b.x - join.x, b.z - join.z))[0]!
  expect(Math.hypot(meeting.x - join.x, meeting.z - join.z)).toBeLessThan(meeting.half)
  expect(Math.abs(meeting.y - join.y)).toBeLessThan(.15)
})

it('holds the brooks in their beds, without water hanging over the banks', () => {
  const join = courses[3]!.at(-1)!
  for (const course of courses.slice(2)) course.forEach((p, i) => {
    const q = course[i - 1]
    if (!q || Math.hypot(p.x - course[0]!.x, p.z - course[0]!.z) < landing + 3 || p.z < -27 || overpass(p) || Math.hypot(p.x - join.x, p.z - join.z) < 5) return
    expect(groundHeight(p), `${p.x},${p.z}`).toBeLessThan(p.y)
    for (const side of [-1, 1]) {
      const off = side * (p.half + 1.1)
      expect(groundHeight({ x: p.x + p.ux * off, z: p.z + p.uz * off }), `${p.x},${p.z} ${side}`).toBeGreaterThan(p.y - .05)
    }
  })
})

it('carries the avenue over the brook', () => {
  const deck = height(span)
  expect(deck - span.level).toBeGreaterThan(1.4)
  expect(waterAt({ x: span.x, z: span.z })).toBeUndefined()
  // Along the deck the way is clear; from the bed nobody comes up through it.
  const line = span.route.points.filter(overpass)
  expect(terrain.resolve(line[0]!, line.at(-1)!, .45, 'bike').blocked).toBe(false)
  for (const side of [-1, 1])
    expect(Math.abs(terrain.resolve({ x: span.x, z: span.z + side * 9 }, span, .45, 'bike').position.z - span.z)).toBeGreaterThan(4)
})

it('leaves buildings and trunks dry', () => {
  for (const o of [...landmarks, ...woods, ...trees.map(([x, z]) => ({ x, z }))]) expect(waterAt({ x: o.x, z: o.z }), `${o.x},${o.z}`).toBeUndefined()
})

it('lets a bicycle ford the brook in the meadow', () => {
  const west = { x: -36, z: 5 }, east = { x: -18, z: 5 }
  for (const [a, b] of [[west, east], [east, west]] as const) {
    const end = terrain.resolve(a, b, .45, 'bike')
    expect(end.blocked).toBe(false)
    expect(Math.hypot(end.position.x - b.x, end.position.z - b.z)).toBeLessThan(.5)
  }
})

it('keeps pools shallow, off the road and open to bicycles', () => {
  pools.forEach((pool, k) => {
    const from = ringSpot(streams[k]!.s), water = waterAt(pool)!
    expect(water.kind).toBe('pool')
    expect(water.depth).toBeGreaterThan(.15)
    expect(water.depth).toBeLessThan(.4)
    expect(terrain.resolve(from, pool, .45, 'bike').blocked).toBe(false)
    expect(terrain.resolve(pool, from, .45, 'bike').blocked).toBe(false)
  })
  for (const p of ring.points) expect(waterAt(p)).toBeUndefined()
})

it('crosses the trail to the lookout as a ford', () => {
  const trail = routes.find(r => r.name === 'lookout')!
  const wet = trail.points.map(p => waterAt(p)).filter(w => w?.kind === 'stream')
  expect(wet.length).toBeGreaterThan(0)
  expect(wet.length * 3).toBeLessThan(12)
  for (const water of wet) expect(water!.depth).toBeLessThan(.2)
})

it('finds puddles on soaked streets only', () => {
  const street = Array.from({ length: 200 }, (_, i) => ({ x: (i % 3 - 1) * 2, z: -20 + i * .25 }))
  const count = (wet: number) => street.filter(p => waterAt(p, wet)?.kind === 'puddle').length
  expect(count(0)).toBe(0)
  expect(count(1)).toBeGreaterThan(10)
  expect(count(1)).toBeLessThan(150)
  expect(waterAt({ x: 29, z: 8 }, 1)).toBeUndefined()
})

const brook: Water = { kind: 'stream', level: .1, depth: .1, drift: { x: 0, z: 0 } }
const riding: Wader = { x: 0, z: 0, yaw: 0, speed: 6, wet: 0, onFoot: false }
const visible = (mesh: InstancedMesh) => Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array[i * 16 + 15 - 5]!).filter(Boolean).length

it('splashes on the way in, keeps spraying inside and leaves dripping tyres', () => {
  const splash = createSplash(p => p.z < -2 && p.z > -6 ? brook : undefined, () => 0, () => .5)
  const [drops, rings] = splash.root.children as [InstancedMesh, InstancedMesh]
  const at = (z: number) => splash.update(.02, { ...riding, z })
  expect(at(0)).toMatchObject({ entered: 0, wading: 0, soaked: 0, inside: false })
  expect(visible(drops)).toBe(0)
  expect(at(-2).entered).toBeGreaterThan(.5)
  expect(visible(drops)).toBeGreaterThan(30)
  const inside = at(-4)
  expect(inside.entered).toBe(0)
  expect(inside.wading).toBe(1)
  for (let i = 0; i < 12; i++) at(-4)
  expect(visible(rings)).toBeGreaterThan(1)
  expect(at(-9).soaked).toBeGreaterThan(.8)
  for (let i = 0; i < 200; i++) at(-9)
  expect(at(-9).soaked).toBe(0)
  expect(visible(drops)).toBe(0)
  expect(visible(rings)).toBe(0)
})

it('barely stirs the water when standing still', () => {
  const splash = createSplash(() => brook, () => 0, () => .5)
  for (let i = 0; i < 50; i++) expect(splash.update(.02, { ...riding, speed: 0 }).entered).toBe(0)
  expect(visible(splash.root.children[0] as InstancedMesh)).toBe(0)
})
