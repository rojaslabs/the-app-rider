import type { Point, Terrain } from '../core/contracts'

export const halfWheelbase = .59

export function contact(terrain: Terrain, center: Point, yaw: number, radius = .34) {
  const east = Math.sin(yaw)
  const north = Math.cos(yaw)
  const sample = (ahead: number, right = 0) => terrain.height({
    x: center.x + east * ahead + north * right,
    z: center.z - north * ahead + east * right,
  })
  // Refine the projected wheelbase once, since the axle spacing is fixed in 3D.
  const estimate = (sample(halfWheelbase) - sample(-halfWheelbase)) / (2 * halfWheelbase)
  const span = halfWheelbase / Math.hypot(1, estimate)
  const grade = (sample(span) - sample(-span)) / (2 * span)
  // A round tyre meets a step before its axle does. Measured against the slope,
  // so an even hill leaves the contact point where it is.
  const wheel = (at: number) => {
    let top = sample(at)
    for (let i = -8; i <= 8; i++) {
      const offset = i * radius / 8
      top = Math.max(top, sample(at + offset) - grade * offset - radius + Math.sqrt(radius ** 2 - offset ** 2))
    }
    return top
  }
  const front = wheel(span)
  const rear = wheel(-span)
  const cross = sample(0, .5) - sample(0, -.5)
  return {
    front,
    rear,
    height: (front + rear) / 2,
    grade,
    pitch: Math.atan(grade),
    bank: Math.atan(cross / Math.hypot(1, grade)),
  }
}
