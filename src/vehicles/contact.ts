import type { Point, Terrain } from '../core/contracts'

export const halfWheelbase = .59

export function contact(terrain: Terrain, center: Point, yaw: number) {
  const east = Math.sin(yaw)
  const north = Math.cos(yaw)
  const sample = (ahead: number, right = 0) => terrain.height({
    x: center.x + east * ahead + north * right,
    z: center.z - north * ahead + east * right,
  })
  // Refine the projected wheelbase once, since the axle spacing is fixed in 3D.
  const estimate = (sample(halfWheelbase) - sample(-halfWheelbase)) / (2 * halfWheelbase)
  const span = halfWheelbase / Math.hypot(1, estimate)
  const front = sample(span)
  const rear = sample(-span)
  const grade = (front - rear) / (2 * span)
  const cross = sample(0, .5) - sample(0, -.5)
  return {
    height: (front + rear) / 2,
    grade,
    pitch: Math.atan(grade),
    bank: Math.atan(cross / Math.hypot(1, grade)),
  }
}
