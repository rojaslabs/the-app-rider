import type { Point } from '../core/contracts'
import { mysticLagoon } from './country'
import { height } from './relief'
import { curve } from './ringline'

export type BrookFlow = Point & { ux: number, uz: number, half: number, y: number, fall: number, time: number }

// Three shallow, crossable woodland brooks descending from mossy springs into the hidden lagoon.
const paths: readonly (readonly (readonly [number, number])[])[] = [
  [[-205, 222], [-203, 234], [-198, 248], [-192, 260], [-188, 268]],
  [[-110, 254], [-124, 266], [-136, 276], [-148, 281], [-159, 282]],
  [[-220, 337], [-208, 331], [-195, 322], [-186, 308], [-182, 294]],
]

export const forestBrookLines: readonly (readonly Point[])[] = paths.map(pts => curve(pts, false))
export const forestBrookSources: readonly (Point & { ux: number, uz: number })[] = forestBrookLines.map(line => {
  const a = line[0]!, b = line[1]!, len = Math.hypot(b.x - a.x, b.z - a.z) || 1
  return { x: a.x, z: a.z, ux: (b.x - a.x) / len, uz: (b.z - a.z) / len }
})

type Seg = { ax: number, az: number, dx: number, dz: number, len: number, ux: number, uz: number, half: number }
const segments: readonly Seg[] = forestBrookLines.flatMap(line => {
  let dist = 0
  return line.slice(1).map((b, i) => {
    const a = line[i]!, dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1
    const mid = dist + len * .5
    dist += len
    const t = Math.min(1, mid / 5)
    const half = .45 + .8 * t * t * (3 - 2 * t)
    return { ax: a.x, az: a.z, dx, dz, len, ux: dx / len, uz: dz / len, half }
  })
})

// Fast check for wheels, splashes and footsteps wading across the forest brooks (always shallow ~16 cm).
export function forestBrookAt(p: Point) {
  if (p.x < -230 || p.x > -102 || p.z < 214 || p.z > 345) return undefined
  for (const s of segments) {
    const t = Math.max(0, Math.min(1, ((p.x - s.ax) * s.dx + (p.z - s.az) * s.dz) / (s.len * s.len)))
    const dist = Math.hypot(p.x - (s.ax + s.dx * t), p.z - (s.az + s.dz * t))
    if (dist < s.half + .2) {
      const ground = height(p), level = Math.max(mysticLagoon.level + .02, ground + .16)
      return { kind: 'stream' as const, level, depth: .16, drift: { x: s.ux * 1.1, z: s.uz * 1.1 } }
    }
  }
}

let cached: readonly (readonly BrookFlow[])[] | undefined
export function forestBrookFlows(): readonly (readonly BrookFlow[])[] {
  if (cached) return cached
  cached = forestBrookLines.map(line => {
    const points: BrookFlow[] = []
    let time = 0, along = 0, ceilY = Infinity
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!, len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(len / .5))
      const ux = (b.x - a.x) / (len || 1), uz = (b.z - a.z) / (len || 1)
      const count = i === line.length - 1 ? n + 1 : n
      for (let k = 0; k < count; k++) {
        const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t
        const ground = height({ x, z })
        // Flow strictly downhill into the lagoon and tuck the last couple metres gently beneath its plane.
        const raw = ground + .12
        ceilY = Math.min(ceilY, raw)
        const submerged = Math.max(0, Math.min(1, (mysticLagoon.level - .15 - ground) / .85))
        const y = Math.max(mysticLagoon.level + .01 - .06 * submerged, ceilY)
        const s = along + len * t
        const head = Math.min(1, s / 5)
        const mouth = Math.max(0, Math.min(1, (mysticLagoon.level + .35 - ground) / 1.1))
        const half = .38 + .87 * head * head * (3 - 2 * head) + .55 * mouth
        if (k > 0 || i > 1) time += (len / n) / 1.4
        // `ux, uz` point across the stream (perpendicular to flow), matching Flow convention in water.ts.
        points.push({ x, z, ux: -uz, uz: ux, half, y, fall: 0, time })
      }
      along += len
    }
    return points
  })
  return cached
}
