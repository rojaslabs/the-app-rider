import type { Pose, Terrain } from './core/contracts'
import { segments } from './world/terrain'

// A ride saved where nothing can stand any more goes on from the closest street.
export function parkingPose(world: Terrain, pose: Pose): Pose {
  const parked = { ...pose, speed: 0 }
  if (!world.resolve(pose, pose, .45).blocked) return parked
  const nearest = segments.filter(lane => lane.surface === 'street')
    .map(lane => lane.offset(pose)).sort((a, b) => a.distance - b.distance)[0]!
  return { ...parked, x: pose.x - nearest.x, z: pose.z - nearest.z }
}
