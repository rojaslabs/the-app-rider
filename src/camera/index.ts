import { PerspectiveCamera } from 'three'
import type { CameraRig } from '../core/contracts'

export function createCamera(): CameraRig {
  const camera = new PerspectiveCamera(54, 1, 0.08, 350)
  let heading: number | undefined
  let distance = 5
  let elevation = 0
  let slope = 0
  return {
    camera,
    follow(dt, pose, terrain) {
      const first = heading === undefined
      heading ??= pose.yaw
      const delta = pose.yaw - heading
      heading += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-10 * dt))
      const east = Math.sin(heading)
      const north = Math.cos(heading)
      const along = (d: number) => ({ x: pose.x + east * d, z: pose.z - north * d })
      const floor = terrain?.height(pose) ?? 0
      const preview = (terrain?.height(along(5)) ?? 0) - floor
      const smooth = (rate: number) => first ? 1 : 1 - Math.exp(-rate * dt)
      elevation += (floor - elevation) * smooth(12)
      slope += (Math.max(-1, Math.min(1, preview)) - slope) * smooth(5)

      // A terrain sweep can slide along walls. Measure only its rearward component.
      const sweep = terrain?.resolve(pose, along(-5), .22, 'bike')
      let reach = 5
      if (sweep?.blocked) {
        const back = (pose.x - sweep.position.x) * east + (sweep.position.z - pose.z) * north
        reach = Math.max(3.4, Math.min(5, back - .2))
      }
      distance += (reach - distance) * smooth(reach < distance ? 14 : 3)
      const behind = along(-distance)
      const ground = terrain?.height(behind) ?? 0
      const y = Math.max(ground + 1.5, elevation + 3.1 - .32 * slope - .18 * (5 - distance))
      camera.position.set(behind.x, y, behind.z)
      // Leave space below the rear tyre while keeping distant ridges in frame.
      const pitch = Math.max(.245 - .085 * slope, Math.atan2(y - floor, distance - .85) - .42)
      camera.lookAt(behind.x + east, y - Math.tan(pitch), behind.z - north)
    },
  }
}
