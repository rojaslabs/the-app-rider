import { homes, obstacles } from './layout'
import { groundHeight } from './relief'
import { zonesNear } from './zones'
import type { Point } from '../core/contracts'

// Buildings only. Posts, trees and fences are thin or low enough to see past.
export const walls = [...obstacles.slice(0, homes.length), ...obstacles.filter(o => o.solid)]

// Straight camera sweep that stops before entering a building.
export function sweepView(from: Point, to: Point, radius: number) {
  const length = Math.hypot(to.x - from.x, to.z - from.z)
  const steps = Math.max(1, Math.ceil(length / .1))
  const near = [...walls, ...zonesNear(from, length + 12).flatMap(o => o.bodies.filter(b => b.solid))]
    .filter(o => Math.abs(o.x - from.x) < o.w + o.r + length + 1 && Math.abs(o.z - from.z) < o.d + o.r + length + 1)
  let position = from
  const level = groundHeight(from)
  for (let i = 1; i <= steps; i++) {
    const next = { x: from.x + (to.x - from.x) * i / steps, z: from.z + (to.z - from.z) * i / steps }
    const inside = near.some(({ x, z, w, d, r }) =>
      Math.hypot(Math.max(0, Math.abs(next.x - x) - w), Math.max(0, Math.abs(next.z - z) - d)) < r + radius)
    // Rock faces count too: a gentle hill never rises this much within the reach of the camera.
    if (inside || groundHeight(next) > level + 2.6) return { position, blocked: true }
    position = next
  }
  return { position: to, blocked: false }
}
