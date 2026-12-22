import type { Pose, Terrain, Vehicle } from './core/contracts'
import { segments } from './world/terrain'

// Switching from a path parks the scooter on the closest street.
export function parkingPose(world: Terrain, vehicle: Vehicle, pose: Pose): Pose {
  const parked = { ...pose, speed: 0 }
  if (!world.resolve(pose, pose, .45, vehicle).blocked) return parked
  const nearest = segments.filter(lane => lane.surface === 'street')
    .map(lane => lane.offset(pose)).sort((a, b) => a.distance - b.distance)[0]!
  return { ...parked, x: pose.x - nearest.x, z: pose.z - nearest.z }
}
