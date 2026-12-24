import { shortcuts } from '../data/shortcuts'
import { routes } from './roads'

// Where the gate of every shortcut stands. `yaw` looks along the way, as the one of a pose does.
export type Gateway = { id: string, x: number, z: number, yaw: number, half: number }
const half = 2.25, post = .14

export const gateways: readonly Gateway[] = shortcuts.map(({ id, gate }) => {
  const { points } = routes.find(r => r.name === id)!
  const away = points.map(p => Math.hypot(p.x - gate.x, p.z - gate.z)), i = Math.max(1, Math.min(points.length - 2, away.indexOf(Math.min(...away))))
  const a = points[i - 1]!, b = points[i + 1]!
  return { id, ...gate, yaw: Math.atan2(b.x - a.x, a.z - b.z), half }
})

// Both posts stay for good, open or closed.
export const postsOf = ({ x, z, yaw, half }: Gateway) => [-1, 1].map(side => {
  const off = side * (half + post - .02)
  return { x: x + Math.cos(yaw) * off, z: z + Math.sin(yaw) * off, r: post }
})
