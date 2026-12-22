import { DirectionalLight, Scene } from 'three'
import { expect, it } from 'vitest'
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
