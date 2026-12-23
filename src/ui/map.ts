import type { Point, Pose, Terrain } from '../core/contracts'
import { relief } from './relief'
import { es } from './es'

export type Road = { points: readonly Point[]; width: number; surface: 'street' | 'trail' }

export function chart(roads: readonly Road[], places: readonly Point[], terrain?: Terrain) {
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
         <polyline points="${path}" stroke="#86502b" stroke-width="3" stroke-dasharray="3 6"/>`
      : `<polyline points="${path}" stroke="#adc39d" stroke-width="${width + 3}"/>
         <polyline points="${path}" stroke="#fff7db" stroke-width="${width}"/>`
  }).join('')
  const lake = 100 + (-32 - z.center) * scale
  return {
    svg: `<svg viewBox="0 0 200 200" aria-hidden="true">
      <rect width="200" height="200" fill="#c9dfaf"/>
      ${terrain ? relief(terrain, { x: x.center, z: z.center }, 200 / scale) : ''}
      <rect x="${100 + (-28 - x.center) * scale}" y="${100 + (-29 - z.center) * scale}" width="${100 * scale}" height="${94 * scale}" rx="3" fill="none" stroke="#245947" opacity=".45" stroke-dasharray="2 4"/>
      <g transform="translate(0 ${lake})"><path fill="#60b9bd" d="M0 -200H200V0H0Z"/>
      <path stroke="#b3e4d6" fill="none" stroke-width="3" d="M0 -2H200M38 -11h16m9 0h6m66 -4h21"/></g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${lines}</g>
      <text x="100" y="14" text-anchor="middle" fill="#113e3a" font-size="15">${es.north}</text>
      <g class="goal" visibility="hidden"><circle r="13" fill="#ee654d" stroke="white" stroke-width="3"/><circle r="5" fill="white"/></g>
      <path class="player" d="M0 -12L9 9L0 5L-9 9Z" fill="#12453f" stroke="white" stroke-width="2.5" stroke-linejoin="round"/>
    </svg>`,
    marker: (point: Point) => `translate(${project(point)})`,
    player: (pose: Pose) => `translate(${project(pose)}) rotate(${pose.yaw * 180 / Math.PI})`,
  }
}
