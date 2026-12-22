import { PerspectiveCamera } from 'three'
import type { CameraRig } from '../core/contracts'

export function createCamera(): CameraRig {
  const camera = new PerspectiveCamera(54, 1, 0.08, 350)
  let heading: number | undefined
  return {
    camera,
    follow(dt, pose) {
      heading ??= pose.yaw
      const delta = pose.yaw - heading
      heading += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-10 * dt))
      const east = Math.sin(heading)
      const north = Math.cos(heading)
      camera.position.set(pose.x - east * 5, 3.1, pose.z + north * 5)
      camera.lookAt(pose.x + east * 4, 0.85, pose.z - north * 4)
    },
  }
}
