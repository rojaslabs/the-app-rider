import type { Point } from '../core/contracts'
import { mysticLagoon } from './country'
import { height } from './relief'
import { curve } from './ringline'

export type BrookFlow = Point & { ux: number, uz: number, half: number, y: number, fall: number, time: number }

// Three shallow, crossable woodland brooks winding through Bosque Misterioso into its hidden lagoon.
const paths: readonly (readonly (readonly [number, number])[])[] = [
  [[-212, 198], [-206, 218], [-202, 238], [-194, 256]],
  [[-110, 254], [-124, 266], [-136, 276], [-148, 281]],
  [[-232, 342], [-210, 332], [-190, 319], [-184, 304]],
]

export const forestBrookLines: readonly (readonly Point[])[] = paths.map(pts => curve(pts, false))

type Seg = { ax: number, az: number, dx: number, dz: number, len: number, ux: number, uz: number, half: number }
const segments: readonly Seg[] = forestBrookLines.flatMap(line =>
  line.slice(1).map((b, i) => {
    const a = line[i]!, dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1
    return { ax: a.x, az: a.z, dx, dz, len, ux: dx / len, uz: dz / len, half: 1.25 }
  }),
)

// Fast check for wheels, splashes and footsteps wading across the forest brooks (always shallow ~16 cm).
export function forestBrookAt(p: Point) {
  if (p.x < -240 || p.x > -102 || p.z < 192 || p.z > 350) return undefined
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
    let time = 0
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!, len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(len / .5))
      const ux = (b.x - a.x) / (len || 1), uz = (b.z - a.z) / (len || 1)
      for (let k = 0; k < n; k++) {
        const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t
        const y = Math.max(mysticLagoon.level + .02, height({ x, z }) + .12)
        time += (len / n) / 1.4
        // `ux, uz` point across the stream (perpendicular to flow), matching Flow convention in water.ts.
        points.push({ x, z, ux: -uz, uz: ux, half: 1.25, y, fall: 0, time })
      }
    }
    return points
  })
  return cached
}
