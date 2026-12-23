import { DirectionalLight, Raycaster, Scene, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { groundMesh } from './ground'
import { terrain } from './terrain'
import { createWorld } from './index'

it('warms the sunlight and fog at the end of the delivery', () => {
  const scene = new Scene()
  const world = createWorld(scene)
  const sun = world.root.children.find(child => child instanceof DirectionalLight)!
  const morning = scene.fog!.color.clone()
  const height = sun.position.y
  world.setDaylight(1)
  expect(sun.position.y).toBeLessThan(height)
  expect(scene.fog!.color.b).toBeLessThan(morning.b)
  world.setDaylight(0)
  expect(scene.fog!.color.equals(morning)).toBe(true)
})

it('keeps the rendered ground under the wheels on either side of each triangle seam', () => {
  const mesh = groundMesh()
  for (const [x, z] of [[0, 24], [-3.4, 11.8], [8.2, -4.9], [24.7, -24.9], [50.9, 54.7]] as const) {
    const ray = new Raycaster(new Vector3(x, 25, z), new Vector3(0, -1, 0))
    const [hit] = ray.intersectObject(mesh)
    expect(hit?.point.y).toBeCloseTo(terrain.height({ x, z }), 5)
  }
})
