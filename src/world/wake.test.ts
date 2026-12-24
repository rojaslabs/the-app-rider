import { Group, InstancedMesh, Matrix4, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { trees } from './layout'
import { painter } from './palette'
import { createPigeons } from './pigeons'
import { terrain } from './terrain'
import { groundAt, markOf } from './tracks'
import { createWake, type Ride } from './wake'

const flat = { height: () => 0 }
const riding: Ride = { x: 0, z: 0, yaw: 0, speed: 6, surface: 'street', skid: 0, bump: 0 }

it('kicks up only the leaves in the way and lets them settle, then restores them out of sight', () => {
  const world = new Group()
  const { brush, finish } = painter(world)
  brush(0, 0, 0, false, 0)('litter', '#ffaa33', .1, .016, 0, .06, .012, .1)
  brush(3, 0, 0, false, 0)('litter', '#ffaa33', 0, .016, 0, .06, .012, .1)
  finish()
  const litter = world.getObjectByName('litter') as InstancedMesh
  const spot = (i: number) => {
    const m = new Matrix4()
    litter.getMatrixAt(i, m)
    return new Vector3().setFromMatrixPosition(m)
  }
  const wake = createWake(world, flat, () => .5)
  expect(wake.update(.02, { ...riding, speed: 0 })).toBe(0)
  expect(wake.update(.02, riding)).toBe(1)
  let highest = 0
  for (let i = 0; i < 300; i++) {
    wake.update(.02, { ...riding, z: -5 - i * .02 })
    highest = Math.max(highest, spot(0).y)
  }
  expect(highest).toBeGreaterThan(.2)
  expect(spot(0).y).toBeCloseTo(.016)
  expect(spot(0).distanceTo(new Vector3(.1, .016, 0))).toBeGreaterThan(.3)
  expect(spot(1).x).toBeCloseTo(3)
  wake.update(.02, { ...riding, z: -60 })
  expect(spot(0).x).toBeCloseTo(.1)
})

it('drops leaves from a tree that gets hit', () => {
  const world = new Group()
  const { brush, finish } = painter(world)
  const [x, z] = trees.find(([, , h]) => h < 8)!
  brush(x + 2, z, 0, false, 0)('litter', '#ffaa33', 0, .016, 0, .06, .012, .1)
  finish()
  const wake = createWake(world, flat, () => .5)
  const height = () => (world.getObjectByName('litter') as InstancedMesh).instanceMatrix.array[13]!
  expect(wake.knock({ x: x + 20, z })).toBeUndefined()
  expect(wake.knock({ x: x + .8, z })).toEqual({ x, z })
  wake.update(.02, { ...riding, x: x + 9, z, speed: 0 })
  expect(height()).toBeGreaterThan(2)
  for (let i = 0; i < 300; i++) wake.update(.02, { ...riding, x: x + 9, z, speed: 0 })
  expect(height()).toBeCloseTo(.016)
})

it('leaves tyre marks on loose ground and when skidding, not on clean asphalt', () => {
  const marked = (ride: Partial<Ride>) => {
    const wake = createWake(new Group(), flat, () => .5)
    for (let i = 0; i < 30; i++) wake.update(.02, { ...riding, ...ride, z: -i * .12 })
    return wake.tracks.count
  }
  expect(marked({})).toBe(0)
  expect(marked({ surface: 'trail' })).toBeGreaterThan(8)
  expect(marked({ skid: .8 })).toBeGreaterThan(8)
})

it('marks each kind of ground with a shade of its own', () => {
  const at = (x: number, z: number) => groundAt({ x, z }, terrain.surface({ x, z }))
  expect(at(0, 10)).toBe('asphalt')
  expect(at(6, 10)).toBe('paving')
  expect(at(12, -9)).toBe('gravel')
  expect(at(386, -50)).toBe('boards')
  expect(at(212, -20)).toBe('sand')
  expect(at(188, 350)).toBe('soil')
  expect(at(112, 486)).toBe('grass')
  // Rubber darkens asphalt evenly; a meadow loses its green and shows the earth.
  const road = markOf('asphalt', .8), lawn = markOf('grass', .8)
  expect(Math.max(...road.tint) - Math.min(...road.tint)).toBeLessThan(.06)
  expect(lawn.tint[1]).toBeLessThan(lawn.tint[0] - .15)
  expect(markOf('asphalt', 0).power).toBe(0)
  expect(markOf('asphalt', .8, 1).power).toBeLessThan(road.power * .6)
  expect(markOf('gravel', .8, 1).tint[0]).toBeLessThan(markOf('gravel', .8).tint[0])
})

it('scares the pigeons once with the wheels or the bell and brings them back later', () => {
  const pigeons = createPigeons(flat)
  const flock = pigeons.flocks[0]!
  const far = { x: flock.spot.x, z: flock.spot.z + 200 }, near = { x: flock.spot.x, z: flock.spot.z + 2 }
  const listening = { x: flock.spot.x, z: flock.spot.z + 12 }
  expect(pigeons.update(.02, 0, near, 0, false)).toBe(0)
  expect(pigeons.update(.02, 0, listening, 5, false)).toBe(0)
  expect(pigeons.update(.02, 0, listening, 0, true)).toBeGreaterThanOrEqual(1)
  let time = 0
  const run = (seconds: number, rider: typeof far) => {
    for (let i = 0; i < seconds * 50; i++) pigeons.update(.02, time += .02, rider, 0, false)
  }
  run(3, listening)
  expect(Math.min(...flock.birds.map(bird => bird.p.y))).toBeGreaterThan(3)
  run(40, far)
  expect(flock.mode).toBe('ground')
  for (const bird of flock.birds) expect(bird.p.distanceTo(bird.home)).toBeLessThan(.01)
  expect(pigeons.update(.02, time, near, 5, false)).toBeGreaterThanOrEqual(1)
})
