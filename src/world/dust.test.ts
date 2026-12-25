import { InstancedMesh, Matrix4, Vector3, type Group } from 'three'
import { expect, it } from 'vitest'
import { createDust, gives, type Tread } from './dust'
import type { Ground } from './tracks'

const flat = { height: () => 0 }, dt = 1 / 60
const calm: Tread = { yaw: 0, speed: 6, skid: 0, bump: 0, wet: 0 }
function numbers() { let seed = 7; return () => (seed = seed * 16807 % 2147483647) / 2147483647 }
function ride(ground: Ground, more: Partial<Tread> = {}, { seconds = 1, still = false } = {}) {
  const dust = createDust(flat, numbers()), tread = { ...calm, ...more }
  let z = 0, highest = 0
  for (let i = 0; i < seconds / dt; i++) {
    z -= tread.speed * dt
    dust.update(dt, { x: 0, z: z - .59 }, { x: 0, z: z + .59 }, ground, tread, still)
    highest = Math.max(highest, top(dust.root))
  }
  return { dust, count: dust.count, highest }
}
const matrix = new Matrix4(), place = new Vector3()
function top(root: Group) {
  let y = 0
  for (const mesh of root.children as InstancedMesh[]) for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, matrix); y = Math.max(y, place.setFromMatrixPosition(matrix).y) }
  return y
}

it('raises dust and crumbs on dirt, and blades on grass', () => {
  const dirt = ride('gravel').count, lawn = ride('grass').count, field = ride('soil').count
  expect(dirt.clouds).toBeGreaterThan(10)
  expect(dirt.crumbs).toBeGreaterThan(10)
  expect(dirt.blades).toBe(0)
  expect(lawn.blades).toBeGreaterThan(20)
  expect(lawn.clouds).toBe(0)
  expect(field.clouds && field.blades).toBeGreaterThan(5)
})

it('stays small: below the saddle and out of the way of the camera', () => {
  for (const ground of ['gravel', 'grass', 'soil', 'sand'] as const) expect(ride(ground, { speed: 9 }).highest).toBeLessThan(.95)
})

it('leaves clean floors alone unless a wheel slides or it rains', () => {
  for (const ground of ['asphalt', 'paving', 'boards'] as const) expect(ride(ground).count).toEqual({ clouds: 0, crumbs: 0, blades: 0 })
  expect(ride('asphalt', { skid: 1 }).count.clouds).toBeGreaterThan(8)
  const wet = ride('asphalt', { wet: 1 }).count
  expect(wet.crumbs).toBeGreaterThan(5)
  expect(wet.clouds).toBe(0)
})

it('turns dust into mud when it rains', () => {
  const { count } = ride('gravel', { wet: 1 })
  expect(count.clouds).toBe(0)
  expect(count.crumbs).toBeGreaterThan(ride('gravel').count.crumbs)
})

it('throws nothing while standing or in the water, and settles within two seconds', () => {
  expect(ride('gravel', { speed: 0 }).count.clouds).toBe(0)
  expect(ride('grass', {}, { still: true }).count.blades).toBe(0)
  const { dust } = ride('grass')
  for (let i = 0; i < 120; i++) dust.update(dt, { x: 0, z: 0 }, { x: 0, z: 1 }, 'grass', { ...calm, speed: 0 })
  expect(dust.count).toEqual({ clouds: 0, crumbs: 0, blades: 0 })
  for (const mesh of dust.root.children) expect(mesh.visible).toBe(false)
})

it('gives about the same whatever the frame rate', () => {
  const thrown = (fps: number) => {
    const dust = createDust(flat, numbers())
    let z = 0
    for (let i = 0; i < fps * .7; i++) { z -= 6 / fps; dust.update(1 / fps, { x: 0, z: z - .59 }, { x: 0, z: z + .59 }, 'grass', calm) }
    return dust.count.blades
  }
  const [slow, fast] = [thrown(20), thrown(120)]
  expect(Math.abs(slow - fast)).toBeLessThanOrEqual(3)
  expect(gives.grass.blades).toBeGreaterThan(0)
})
