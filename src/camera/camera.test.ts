import { expect, it } from 'vitest'
import { createCamera } from './index'

it('snaps initially and follows through the yaw wrap without orbiting the long way', () => {
  const rig = createCamera()
  const pose = { x: 0, z: 24, yaw: Math.PI, speed: 0 }
  rig.follow(0, pose)
  expect(rig.camera.position.z).toBeCloseTo(19)
  rig.follow(.05, { ...pose, yaw: -Math.PI + .2 })
  expect(rig.camera.position.x).toBeGreaterThan(0)
  expect(rig.camera.position.x).toBeLessThan(1)
})

it('tracks elevated terrain, clears ridges and eases back after obstruction', () => {
  const rig = createCamera()
  const pose = { x: 0, z: 0, yaw: 0, speed: 3 }
  let blocked = true
  const terrain: import('../core/contracts').Terrain = {
    height: p => 14 + p.z * .2,
    surface: () => 'offroad',
    resolve: (_, to) => ({ blocked, position: blocked ? { x: 0, z: 4 } : to }),
  }
  rig.follow(0, pose, terrain)
  const position = rig.camera.position
  expect(position.z).toBeLessThan(4)
  expect(position.y).toBeGreaterThan(terrain.height(position) + 1)
  const previous = position.z
  blocked = false
  rig.follow(.05, pose, terrain)
  expect(position.z).toBeGreaterThan(previous)
  expect(position.z).toBeLessThan(5)
  rig.follow(.05, { ...pose, z: 30 }, terrain)
  expect(position.y).toBeGreaterThan(terrain.height(position) + 1)
})
