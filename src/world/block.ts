import type { Point } from '../core/contracts'

// The street around the heart of the villa: a rectangle with rounded corners, given by its centre
// line. Everything that paints, paves or rides on it measures from here.
export const block = { x: 22, z: 8, w: 22, d: 32, r: 7.5 }

// Metres from the centre line, negative on the inside.
export function blockSide(x: number, z: number) {
  const u = Math.abs(x - block.x) - block.w + block.r, v = Math.abs(z - block.z) - block.d + block.r
  return (u > 0 && v > 0 ? Math.sqrt(u * u + v * v) : Math.max(u, v)) - block.r
}
export const townRoad = ({ x, z }: Point) => Math.abs(blockSide(x, z))

// The line `d` metres outside the centre one (inside if negative), clockwise from the north-west
// corner, with as many points on every line so that several of them can be sewn together.
export function blockLine(d: number, straight = 1, bend = 6): Point[] {
  const points: Point[] = [], { x, z, w, d: h, r } = block, radius = r + d
  const corners = [[-1, -1, Math.PI], [1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2]] as const
  corners.forEach(([sx, sz, from], k) => {
    const cx = x + sx * (w - r), cz = z + sz * (h - r)
    for (let i = 0; i < bend; i++) { const a = from + i / bend * Math.PI / 2; points.push({ x: cx + Math.cos(a) * radius, z: cz + Math.sin(a) * radius }) }
    const [nx, nz, to] = corners[(k + 1) % 4]!, end = from + Math.PI / 2
    const ax = cx + Math.cos(end) * radius, az = cz + Math.sin(end) * radius, bx = x + nx * (w - r) + Math.cos(to) * radius, bz = z + nz * (h - r) + Math.sin(to) * radius
    for (let i = 0; i < straight; i++) points.push({ x: ax + (bx - ax) * i / straight, z: az + (bz - az) * i / straight })
  })
  return points
}
