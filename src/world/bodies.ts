import type { Point } from '../core/contracts'
import { obstacles } from './layout'
import { zonesNear, type Body } from './zones'

// Everything solid near a spot: the hand-placed things around the villa, by squares of 8 m, plus
// whatever stands in the zones of the open country.
const cell = 8, margin = 2.5, square = (i: number, j: number) => (i + 500) * 1000 + j + 500
const squares = new Map<number, Body[]>()
for (const o of obstacles)
  for (let i = Math.floor((o.x - o.w - o.r - margin) / cell); i <= Math.floor((o.x + o.w + o.r + margin) / cell); i++)
    for (let j = Math.floor((o.z - o.d - o.r - margin) / cell); j <= Math.floor((o.z + o.d + o.r + margin) / cell); j++) {
      const list = squares.get(square(i, j))
      if (list) list.push(o)
      else squares.set(square(i, j), [o])
    }
const none: readonly Body[] = []

// Bodies whose surface may be within two metres.
export function bodiesAt(p: Point): readonly Body[] {
  const own = squares.get(square(Math.floor(p.x / cell), Math.floor(p.z / cell))) ?? none
  const zones = zonesNear(p, margin + 8)
  return zones.length ? [...own, ...zones.flatMap(o => o.bodies)] : own
}
