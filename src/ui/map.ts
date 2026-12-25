import type { Point, Pose } from '../core/contracts'
import { createRelief, type Land } from './relief'
import { es } from './es'
import { coast, shoreline } from '../data/island'

export type Road = { points: readonly Point[]; width: number; surface: 'street' | 'trail' }
export type Region = Point & { name: string, label?: Point }
type Extras = {
  land?: Land | undefined
  sights?: readonly (Point & { id: string })[] | undefined
  brooks?: readonly (readonly Point[])[] | undefined
  ponds?: readonly (readonly Point[])[] | undefined
  regions?: readonly Region[] | undefined
  // Drawn from the start but out of sight until each one opens.
  shortcuts?: readonly { id: string, road: Road }[] | undefined
}

// One drawing of 200 by 200 for the whole valley. The small map looks at a piece of it from closer,
// so pins and letters live in groups of class `pin`, which every map draws at its own size.
export function chart(roads: readonly Road[], places: readonly Point[], { land, sights = [], brooks = [], ponds = [], regions = [], shortcuts = [] }: Extras = {}) {
  const points = [...roads.flatMap(r => r.points), ...places, { x: -28, z: -29 }, { x: 72, z: 65 }]
  function span(values: number[]) {
    const min = Math.min(...values)
    const max = Math.max(...values)
    return { center: (max + min) / 2, length: max - min }
  }
  const x = span(points.map(p => p.x))
  const z = span(points.map(p => p.z))
  const scale = 160 / Math.max(x.length, z.length)
  const project = (point: Point) => [100 + (point.x - x.center) * scale, 100 + (point.z - z.center) * scale].join(',')
  const width = (road: Road) => Math.max(road.surface === 'trail' ? 1 : 1.5, road.width * scale), rim = Math.min(2, 4 * scale)
  // Layer by layer, not road by road: an outline drawn late would cut the road it joins.
  const paths = [...roads.map(road => ({ road, id: '' })), ...shortcuts].map(({ road, id }) => ({ ...road, id, wide: width(road), path: road.points.map(project).join(' ') }))
  const layer = (surface: Road['surface'], stroke: string, size: (wide: number) => number, more = '') => paths.filter(o => o.surface === surface)
    .map(o => `<polyline points="${o.path}" stroke="${stroke}" stroke-width="${size(o.wide)}"${more}${o.id ? ` data-shortcut="${o.id}" visibility="hidden"` : ''}/>`).join('')
  const lines = layer('trail', '#c9a468', wide => wide + rim * .8) + layer('street', '#7f9a74', wide => wide + rim) + layer('trail', '#f6d696', wide => wide)
    + layer('trail', '#86502b', wide => Math.min(3, wide * .4), ` stroke-dasharray="${4 * scale} ${7 * scale}"`) + layer('street', '#fff7db', wide => wide)
  const water = brooks.map(line => `<polyline class="brook" points="${line.map(project).join(' ')}" stroke="#60b9bd" stroke-width="${Math.min(2.6, 3.6 * scale)}"/>`).join('')
    + ponds.map(line => `<polygon points="${line.map(project).join(' ')}" fill="#60b9bd" stroke="#e8d9a8" stroke-width="${Math.min(2, 3 * scale)}"/>`).join('')
  const lake = 100 + (-32 - z.center) * scale
  const relief = land && createRelief(land, { x: x.center, z: z.center }, 200 / scale)
  const playa = [
    ...Array.from({ length: 29 }, (_, i) => coast(-.68 + i * 1.36 / 28, 0)),
    ...Array.from({ length: 29 }, (_, i) => coast(.68 - i * 1.36 / 28, 66 * Math.cos(.68 - i * 1.36 / 28) ** 2.2 + 8)),
  ]
  return {
    svg: `<svg viewBox="0 0 200 200" aria-hidden="true">
      <rect width="200" height="200" fill="#c9dfaf"/>
      ${relief?.svg ?? ''}
      <g transform="translate(0 ${lake})"><path fill="#60b9bd" d="M0 -200H200V0H0Z"/>
      <path stroke="#b3e4d6" fill="none" stroke-width="${Math.min(3, 5 * scale)}" d="M0 0H200M38 -11h16m9 0h6m66 -4h21"/></g>
      <polygon points="${shoreline.map(project).join(' ')}" fill="#bcd996" stroke="#f2db9b" stroke-width="${8 * scale}"/>
      <polygon points="${playa.map(project).join(' ')}" fill="#f2db9b"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${water}${lines}</g>
      <text x="100" y="12" text-anchor="middle" fill="#113e3a" font-size="11">${es.north}</text>
      ${regions.map(p => `<text class="region" transform="translate(${project(p.label ?? p)})" text-anchor="middle">${p.name}</text>`).join('')}
      ${sights.map(p => `<g class="sight" data-sight="${p.id}" transform="translate(${project(p)})"><g class="pin"><circle r="4.2"/><path d="M0 -2.4L.7 -.8L2.4 -.6L1.1 .5L1.5 2.2L0 1.3L-1.5 2.2L-1.1 .5L-2.4 -.6L-.7 -.8Z"/></g></g>`).join('')}
      <g class="goal" visibility="hidden"><g class="pin"><circle r="13" fill="#ee654d" stroke="white" stroke-width="3"/><circle r="5" fill="white"/></g></g>
      <g class="player"><path class="pin" d="M0 -12L9 9L0 5L-9 9Z" fill="#12453f" stroke="white" stroke-width="2.5" stroke-linejoin="round"/></g>
    </svg>`,
    scale,
    at: (point: Point) => [100 + (point.x - x.center) * scale, 100 + (point.z - z.center) * scale] as const,
    marker: (point: Point) => `translate(${project(point)})`,
    player: (pose: Pose) => `translate(${project(pose)}) rotate(${pose.yaw * 180 / Math.PI})`,
    // Works on the hills for a few milliseconds. Once they are ready, hands over their picture.
    refine: (budget: number, done: (picture: string) => void) => relief?.refine(budget, done),
  }
}
