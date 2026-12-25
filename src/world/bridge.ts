import type { Brush } from './palette'
import { causeway, islandSpan, railOffset, ring, type RoadPoint } from './roads'
import { island } from '../data/island'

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
    return 6.4 + 7.1 * ((u - .5) / ((b - a) / 2)) ** 2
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
  const exit = (p: RoadPoint, side: number) => side < 0 && Math.abs(p.x - island.x) < causeway.width / 2 + 2
  span.forEach((p, i) => {
    if (i) {
      // Deck box, kerb beams and three rails on each side.
      beam(world, steel, edge(i - 1, 0, 0, -.42), edge(i, 0, 0, -.42), ring.width + .5, .7)
      for (const side of [-1, 1]) {
        beam(world, cable, edge(i - 1, side, half + .5, sag(u(span[i - 1]!))), edge(i, side, half + .5, sag(u(p))), .17, .17)
        if (exit(p, side) || exit(span[i - 1]!, side)) continue
        beam(world, paint, edge(i - 1, side, half + .22, -.1), edge(i, side, half + .22, -.1), .34, .56)
        for (const y of [.45, .78]) beam(thin, steel, edge(i - 1, side, half + .12, y), edge(i, side, half + .12, y), .05, .06)
        beam(world, paint, edge(i - 1, side, half + .12, 1.12), edge(i, side, half + .12, 1.12), .11, .1)
      }
    }
    for (const side of [-1, 1]) {
      if (exit(p, side)) continue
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
  // An independent span descends from the crown to the island.
  for (const side of [-1, 1]) {
    const top = causeway.points[0]!
    world('pole', steel, island.x + side * 9, top.y + 2, -60.8, .1, 4.4, .1)
    const anchor = span.reduce((best, p, i) => !exit(p, -1) && (p.x - island.x) * side > 0 &&
      Math.abs(p.x - island.x) < Math.abs(span[best]!.x - island.x) ? i : best, 0)
    // Follow the round corner of the junction instead of crossing the turn with a straight rail.
    const [x, y, z] = edge(anchor, -1, half + .12, 0) as [number, number, number]
    const bend = (t: number, h: number) => [
      island.x + side * railOffset + (x - island.x - side * railOffset) * (1 - t) ** 2,
      y + (top.y - y) * t + h, z + (causeway.points[3]!.z - z) * t ** 2,
    ]
    for (let i = 1; i <= 6; i++) {
      const [px, py, pz] = bend(i / 6, .5) as [number, number, number]
      if (i % 2 === 0) world('box', deep, px, py, pz, .14, 1.22, .14)
      for (const h of [-.14, .56, 1.1]) beam(world, h === .56 ? steel : paint, bend((i - 1) / 6, h), bend(i / 6, h), .25, h < 0 ? .6 : .12)
    }
  }
  for (const [i, p] of islandSpan.entries()) {
    const a = islandSpan[i - 1]
    if (!a || i === 1) continue
    const at = (o: RoadPoint, x: number, y: number) => [o.x + x, o.y + y, o.z]
    beam(world, steel, at(a, 0, -.43), at(p, 0, -.43), causeway.width + .4, .7)
    if (i <= 3) continue
    for (const side of [-1, 1]) {
      const dx = side * railOffset
      world('box', deep, p.x + dx, p.y + .5, p.z, .14, 1.22, .14)
      for (const y of [-.04, .56, 1.1]) beam(world, y === .56 ? steel : paint, at(a, dx, y), at(p, dx, y), .17, y < 0 ? .45 : .12)
      if (i % 6 === 0) {
        world('pole', stone, p.x + dx * .76, p.y / 2 - 1, p.z, .8, p.y + 1.4, .8)
        world('pole', steel, p.x + dx, p.y + 2, p.z, .08, 4, .08)
        world('glow', '#ffe6a8', p.x + dx, p.y + 4, p.z, .4, .55, .4)
        lantern(p.x + dx, p.y + 3.8, p.z)
      }
    }
  }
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
