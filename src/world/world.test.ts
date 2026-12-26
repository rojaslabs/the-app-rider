import { DirectionalLight, type Fog, Raycaster, Scene, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { climate } from './climate'
import { groundMesh } from './ground'
import { height } from './relief'
import { skyAt } from './sky'
import { terrain } from './terrain'
import { createWorld } from './index'

it('follows the hour and the weather with the sunlight, the fog and the wet ground', () => {
  const scene = new Scene()
  const world = createWorld(scene)
  const sun = world.root.children.find(child => child instanceof DirectionalLight)!
  const mist = scene.fog as Fog
  world.setSky(skyAt(12))
  const noon = { color: mist.color.clone(), far: mist.far, power: sun.intensity }
  const near = mist.near
  world.setSky(skyAt(12), { x: 0, y: 85, z: 0 })
  expect(mist.far).toBeLessThan(noon.far / 2)
  expect(mist.near).toBe(near)
  world.setSky(skyAt(18.7))
  expect(mist.color.b / mist.color.r).toBeLessThan(noon.color.b / noon.color.r)
  world.setSky(skyAt(12, 'rain'))
  expect(sun.intensity).toBeLessThan(noon.power)
  expect(mist.far).toBeLessThan(noon.far)
  expect(climate.wet.value).toBe(1)
  world.setSky(skyAt(12), { x: 105, y: 4, z: -13 })
  expect(climate.wet.value).toBe(0)
  expect(mist.color.equals(noon.color)).toBe(true)
  expect(sun.target.position.distanceTo(new Vector3(105, 4, -13))).toBeLessThan(.2)
})

it('keeps the rendered ground under the wheels on either side of each triangle seam', () => {
  const mesh = groundMesh()
  for (const [x, z] of [[0, 24], [-3.4, 11.8], [8.2, -4.9], [24.7, -24.9], [50.9, 54.7]] as const) {
    const ray = new Raycaster(new Vector3(x, 25, z), new Vector3(0, -1, 0))
    const [hit] = ray.intersectObject(mesh)
    expect(hit?.point.y).toBeCloseTo(terrain.height({ x, z }), 5)
  }
})

it('raises the pavement above the road and lowers it at the crossings', () => {
  const ground = groundMesh()
  const top = (x: number, z: number) =>
    new Raycaster(new Vector3(x, 25, z), new Vector3(0, -1, 0)).intersectObject(ground)[0]!.point.y
  for (const [x, z] of [[-5.9, 20], [5.9, 24], [38.3, 20], [12, 45.7]] as const) {
    expect(top(x, z)).toBeGreaterThan(height({ x, z }) + .12)
    expect(terrain.height({ x, z })).toBeCloseTo(height({ x, z }) + .14)
  }
  expect(terrain.height({ x: 5.9, z: 1 })).toBeLessThan(height({ x: 5.9, z: 1 }) + .05)
})
