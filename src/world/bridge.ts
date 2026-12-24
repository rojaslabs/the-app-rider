import type { Brush } from './palette'
import { ring, type RoadPoint } from './roads'

const paint = '#c9492f', deep = '#96382a', steel = '#5b656b', stone = '#9c948a', cable = '#7a3a2f'

// Suspension bridge carrying the ring road across the lake.
export function bridge(brush: Brush, lantern: (x: number, y: number, z: number) => void) {
  const span = ring.points.filter(p => p.z < -28)
  const first = span[0]!.s, length = span[span.length - 1]!.s - first
  const towers = [.27, .73]
  const half = ring.width / 2
  // Height of the main cable above the deck.
  function sag(u: number) {
    const [a, b] = towers as [number, number]
    if (u < a) return 1.1 + 12.4 * (u / a) ** 1.7
    if (u > b) return 1.1 + 12.4 * ((1 - u) / (1 - b)) ** 1.7
    return 1.9 + 11.6 * ((u - .5) / ((b - a) / 2)) ** 2
  }
  type Local = ReturnType<Brush>
  function beam(draw: Local, color: string, a: number[], b: number[], w: number, h: number) {
    const [dx, dy, dz] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!]
    const flat = Math.hypot(dx, dz)
    draw('box', color, (a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2, (a[2]! + b[2]!) / 2, w, h, Math.hypot(flat, dy) + .04,
      Math.atan2(dx, dz), -Math.atan2(dy, flat))
  }
  const world = brush(0, 0, 0, true, 0), thin = brush(0, 0, 0, false, 0)
  const edge = (i: number, side: number, out: number, up: number) => {
    const p = span[i]!, a = span[Math.max(0, i - 1)]!, b = span[Math.min(span.length - 1, i + 1)]!
    const l = Math.hypot(b.x - a.x, b.z - a.z)
    return [p.x - (b.z - a.z) / l * side * out, p.y + up, p.z + (b.x - a.x) / l * side * out]
  }
  const u = (p: RoadPoint) => (p.s - first) / length
  span.forEach((p, i) => {
    if (i) {
      // Deck box, kerb beams and three rails on each side.
      beam(world, steel, edge(i - 1, 0, 0, -.42), edge(i, 0, 0, -.42), ring.width + .5, .7)
      for (const side of [-1, 1]) {
        beam(world, paint, edge(i - 1, side, half + .22, -.1), edge(i, side, half + .22, -.1), .34, .56)
        for (const y of [.45, .78]) beam(thin, steel, edge(i - 1, side, half + .12, y), edge(i, side, half + .12, y), .05, .06)
        beam(world, paint, edge(i - 1, side, half + .12, 1.12), edge(i, side, half + .12, 1.12), .11, .1)
        beam(world, cable, edge(i - 1, side, half + .5, sag(u(span[i - 1]!))), edge(i, side, half + .5, sag(u(p))), .17, .17)
      }
    }
    for (const side of [-1, 1]) {
      const [x, y, z] = edge(i, side, half + .12, .5) as [number, number, number]
      world('box', deep, x, y, z, .11, 1.25, .11)
      const top = sag(u(p))
      if (top > 1.6) beam(thin, cable, edge(i, side, half + .5, .1), edge(i, side, half + .5, top), .045, .045)
      if (i % 6 === 3 && side === (i % 12 === 3 ? 1 : -1)) {
        const [lx, ly, lz] = edge(i, side, half + .16, 0) as [number, number, number]
        const [hx, , hz] = edge(i, side, half - 1.1, 0) as [number, number, number]
        world('pole', steel, lx, ly + 2.3, lz, .06, 4.6, .06)
        beam(world, steel, [lx, ly + 4.55, lz], [hx, ly + 4.75, hz], .08, .08)
        world('glow', '#ffe2a6', hx, ly + 4.66, hz, .34, .09, .34)
        lantern(hx, ly + 4.4, hz)
      }
    }
  })
  for (const at of towers) {
    const i = span.findIndex(p => u(p) >= at)
    for (const side of [-1, 1]) {
      const [x, y, z] = edge(i, side, half + .55, 0) as [number, number, number]
      const yaw = Math.atan2(span[i + 1]!.x - span[i - 1]!.x, span[i + 1]!.z - span[i - 1]!.z)
      const leg = brush(x, z, yaw, true, y)
      leg('box', paint, 0, 4.2, 0, .95, 19.4, 1.35)
      leg('box', deep, 0, 4.2, 0, 1.06, 19.4, .5)
      leg('box', paint, 0, 13.95, 0, 1.25, .5, 1.7)
      leg('cone', deep, 0, 14.7, 0, .5, 1.1, .5)
      leg('glow', '#ff5a3c', 0, 15.4, 0, .16, .16, .16)
      leg('pole', stone, 0, -6.4, 0, 1.7, 4.4, 1.7)
    }
    for (const [y, h] of [[6.2, .7], [9.7, .7], [13.1, 1]] as const)
      beam(world, paint, edge(i, -1, half + .55, y), edge(i, 1, half + .55, y), .8, h)
    for (const [low, high] of [[6.5, 9.4], [10, 12.7]] as const) for (const side of [-1, 1])
      beam(world, deep, edge(i, -side, half + .5, low), edge(i, side, half + .5, high), .3, .3)
  }
}
