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
