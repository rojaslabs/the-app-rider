import type { Point, Terrain } from '../core/contracts'

export type Road = { points: readonly Point[], width: number, surface: 'street' | 'trail' }
export const roads: readonly Road[] = [
  { surface: 'street', width: 10, points: [
    { x: 0, z: 40 }, { x: 0, z: -24 }, { x: 44, z: -24 },
    { x: 44, z: 40 }, { x: 0, z: 40 },
  ] },
  { surface: 'trail', width: 5, points: [{ x: 0, z: 6 }, { x: 24, z: -24 }] },
]

export const segments = roads.flatMap(({ surface, width, points }) =>
  points.slice(1).map((b, i) => {
    const a = points[i]!
    const dx = b.x - a.x, dz = b.z - a.z
    const length = Math.hypot(dx, dz)
    const ux = dx / length, uz = dz / length
    function offset(p: Point) {
      const t = Math.max(0, Math.min(length, (p.x - a.x) * ux + (p.z - a.z) * uz))
      const x = p.x - a.x - t * ux, z = p.z - a.z - t * uz
      return { x, z, distance: Math.hypot(x, z) }
    }
    return { surface, width, a, b, length, offset }
  }))

export const terrain: Terrain = {
  height: () => 0,
  surface: p => segments.find(s => s.offset(p).distance <= s.width / 2)?.surface ?? 'offroad',
  resolve(from, to, radius, vehicle) {
    // Erode each road capsule by the disc radius. Scenery stays outside these corridors.
    const lanes = segments.filter(s => vehicle === 'bike' || s.surface === 'street')
    const valid = (p: Point) => lanes.some(s => s.offset(p).distance + radius <= s.width / 2 + 1e-8)
    if (!valid(from)) return { position: from, blocked: true }
    const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.1))
    const dx = (to.x - from.x) / steps, dz = (to.z - from.z) / steps
    let position = from
    let blocked = false
    for (let i = 0; i < steps; i++) {
      const next = { x: position.x + dx, z: position.z + dz }
      if (valid(next)) {
        position = next
        continue
      }
      blocked = true
      // Slide along the nearest edge that belongs to the current corridor.
      let best = Infinity
      let slide = position
      for (const lane of lanes) {
        const limit = lane.width / 2 - radius
        if (lane.offset(position).distance > limit + 1e-8) continue
        const { x, z, distance } = lane.offset(next)
        const excess = distance - limit
        if (excess < best) {
          best = excess
          slide = { x: next.x - x * excess / distance, z: next.z - z * excess / distance }
        }
      }
      if (Math.hypot(slide.x - position.x, slide.z - position.z) < 1e-9) break
      position = slide
    }
    return { position, blocked }
  },
}
