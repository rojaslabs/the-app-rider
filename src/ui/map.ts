import type { Point, Pose } from '../core/contracts'
import { es } from './es'

export type Road = { points: readonly Point[]; width: number; surface: 'street' | 'trail' }

export function chart(roads: readonly Road[], places: readonly Point[]) {
  const points = [...roads.flatMap(r => r.points), ...places, { x: 0, z: 24 }]
  function span(values: number[]) {
    const min = Math.min(...values)
    const max = Math.max(...values)
    return { center: (max + min) / 2, length: max - min }
  }
  const x = span(points.map(p => p.x))
  const z = span(points.map(p => p.z))
  const scale = 138 / Math.max(48, x.length, z.length)
  const project = (point: Point) => [100 + (point.x - x.center) * scale, 100 + (point.z - z.center) * scale].join(',')
  const lines = roads.map(road => {
    const path = road.points.map(project).join(' ')
    const width = road.width * scale
    return road.surface === 'trail'
      ? `<polyline points="${path}" stroke="#947b54" stroke-width="3" stroke-dasharray="3 6"/>`
      : `<polyline points="${path}" stroke="#adc39d" stroke-width="${width + 3}"/>
         <polyline points="${path}" stroke="#fff7db" stroke-width="${width}"/>`
  }).join('')
  const lake = 100 + (-29 - z.center) * scale
  return {
    svg: `<svg viewBox="0 0 200 200" aria-hidden="true">
      <rect width="200" height="200" fill="#c9dfaf"/>
      <path fill="#a9cf99" d="M0 60Q86 76 26 130T0 200M200 96Q126 114 149 200H200"/>
      <g transform="translate(0 ${lake})"><path fill="#73c8c6" d="M0 -200H200V0Q155 -5 100 0T0 0"/>
      <path stroke="#c5eddf" fill="none" stroke-width="3" d="M38 -11h16m9 0h6m66 -4h21"/></g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${lines}</g>
      <circle cx="21" cy="21" r="14" fill="#164d46"/>
      <text x="21" y="27" text-anchor="middle" fill="white" font-size="16">${es.north}</text>
      <g class="goal" visibility="hidden"><circle r="13" fill="#ee654d" stroke="white" stroke-width="3"/><circle r="5" fill="white"/></g>
      <path class="player" d="M0 -15L11 11L0 6L-11 11Z" fill="#12453f" stroke="white" stroke-width="3" stroke-linejoin="round"/>
    </svg>`,
    marker: (point: Point) => `translate(${project(point)})`,
    player: (pose: Pose) => `translate(${project(pose)}) rotate(${pose.yaw * 180 / Math.PI})`,
  }
}
