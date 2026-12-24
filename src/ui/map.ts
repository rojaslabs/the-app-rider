import type { Point, Pose, Terrain } from '../core/contracts'
import { relief } from './relief'
import { es } from './es'

export type Road = { points: readonly Point[]; width: number; surface: 'street' | 'trail' }

export function chart(roads: readonly Road[], places: readonly Point[], terrain?: Terrain, sights: readonly (Point & { id: string })[] = [], waters: readonly (readonly Point[])[] = []) {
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
  const lines = roads.map(road => {
    const path = road.points.map(project).join(' ')
    const width = road.width * scale
    return road.surface === 'trail'
      ? `<polyline points="${path}" stroke="#f6d696" stroke-width="${width}"/>
         <polyline points="${path}" stroke="#86502b" stroke-width="${Math.min(3, width * .55)}" stroke-dasharray="3 5"/>`
      : `<polyline points="${path}" stroke="#adc39d" stroke-width="${width + 2}"/>
         <polyline points="${path}" stroke="#fff7db" stroke-width="${width}"/>`
  }).join('')
  const brooks = waters.map(line => `<polyline class="brook" points="${line.map(project).join(' ')}" stroke="#60b9bd" stroke-width="2.6"/>`).join('')
  const lake = 100 + (-32 - z.center) * scale
  return {
    svg: `<svg viewBox="0 0 200 200" aria-hidden="true">
      <rect width="200" height="200" fill="#c9dfaf"/>
      ${terrain ? relief(terrain, { x: x.center, z: z.center }, 200 / scale) : ''}
      <g transform="translate(0 ${lake})"><path fill="#60b9bd" d="M0 -200H200V0H0Z"/>
      <path stroke="#b3e4d6" fill="none" stroke-width="3" d="M0 -2H200M38 -11h16m9 0h6m66 -4h21"/></g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${brooks}${lines}</g>
      <text x="100" y="14" text-anchor="middle" fill="#113e3a" font-size="15">${es.north}</text>
      ${sights.map(p => `<g class="sight" data-sight="${p.id}" transform="translate(${project(p)})"><circle r="4.2"/><path d="M0 -2.4L.7 -.8L2.4 -.6L1.1 .5L1.5 2.2L0 1.3L-1.5 2.2L-1.1 .5L-2.4 -.6L-.7 -.8Z"/></g>`).join('')}
      <g class="goal" visibility="hidden"><circle r="13" fill="#ee654d" stroke="white" stroke-width="3"/><circle r="5" fill="white"/></g>
      <path class="player" d="M0 -12L9 9L0 5L-9 9Z" fill="#12453f" stroke="white" stroke-width="2.5" stroke-linejoin="round"/>
    </svg>`,
    at: (point: Point) => [100 + (point.x - x.center) * scale, 100 + (point.z - z.center) * scale] as const,
    marker: (point: Point) => `translate(${project(point)})`,
    player: (pose: Pose) => `translate(${project(pose)}) rotate(${pose.yaw * 180 / Math.PI})`,
  }
}
