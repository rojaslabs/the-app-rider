import type { Point } from '../core/contracts'

export const step = 3

// Centripetal-looking curve through hand-placed points, resampled evenly.
export function curve(points: readonly (readonly [number, number])[], closed: boolean) {
  const n = points.length
  const at = (i: number) => points[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]!
  const dense: Point[] = []
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < 40; k++) {
      const t = k / 40
      const mix = (j: 0 | 1) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
        + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)
      dense.push({ x: mix(0), z: mix(1) })
    }
  }
  const last = closed ? points[0]! : points[n - 1]!
  dense.push({ x: last[0], z: last[1] })
  let total = 0
  const travelled = dense.map((p, i) => i ? total += Math.hypot(p.x - dense[i - 1]!.x, p.z - dense[i - 1]!.z) : 0)
  const count = Math.round(total / step)
  let j = 0
  return Array.from({ length: count + 1 }, (_, i) => {
    const s = total * i / count
    while (j < dense.length - 2 && travelled[j + 1]! < s) j++
    const a = dense[j]!, b = dense[j + 1]!
    const t = Math.min(1, Math.max(0, (s - travelled[j]!) / (travelled[j + 1]! - travelled[j]!)))
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, s }
  })
}

// Centre line of the ring road, clockwise on the map: the right-hand side looks at the town.
export const ringPoints = [
  [-62, 33], [-65, 8], [-60, -14], [-46, -36], [-20, -56], [22, -66], [64, -56], [91, -36], [105, -13],
  [110, 11], [107, 33], [111, 58], [102, 86], [78, 104], [45, 111], [12, 113], [-20, 107], [-46, 92], [-61, 64],
] as const
export const ringLine = curve(ringPoints, true)
export const ringLength = ringLine[ringLine.length - 1]!.s

// Only a few pieces of the ring can be the closest one from any given 8 m square.
const cell = 8, close = new Map<number, number[]>()
function candidates(x: number, z: number) {
  const i = Math.floor(x / cell), j = Math.floor(z / cell), key = (i + 500) * 1000 + j + 500
  let list = close.get(key)
  if (list) return list
  const cx = (i + .5) * cell, cz = (j + .5) * cell, far = ringLine.map(p => Math.hypot(p.x - cx, p.z - cz))
  // Half a piece, plus the diagonal of the square on both ends.
  const limit = Math.min(...far) + cell * 1.415 + step + .5
  list = []
  for (let k = 1; k < ringLine.length; k++) if (Math.min(far[k - 1]!, far[k]!) < limit) list.push(k)
  close.set(key, list)
  return list
}

// Closest spot of the ring: metres along it, metres from the edge of the asphalt, and the side.
export function ringAt(x: number, z: number) {
  let best = Infinity, s = 0, side = 0
  for (const i of candidates(x, z)) {
    const a = ringLine[i - 1]!, b = ringLine[i]!
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2))
    const ex = x - a.x - dx * t, ez = z - a.z - dz * t, d = ex * ex + ez * ez
    if (d >= best) continue
    best = d
    s = a.s + (b.s - a.s) * t
    side = ez * dx - ex * dz
  }
  return { s, out: Math.sqrt(best) - 4.5, outer: side < 0 }
}
// Spot on the ring at `s`, moved `out` metres from the asphalt: positive towards the mountain.
export function ringSpot(s: number, out = -4.5) {
  s = (s % ringLength + ringLength) % ringLength
  const i = Math.min(ringLine.length - 2, Math.floor(s / ringLength * (ringLine.length - 1)))
  const a = ringLine[i]!, b = ringLine[i + 1]!, t = (s - a.s) / (b.s - a.s), l = b.s - a.s
  const ux = (b.x - a.x) / l, uz = (b.z - a.z) / l
  return { x: a.x + (b.x - a.x) * t + uz * (4.5 + out), z: a.z + (b.z - a.z) * t - ux * (4.5 + out), ux, uz }
}
