import type { Point, Pose } from '../core/contracts'
import { createRelief, type Land } from './relief'
import { coast, shoreline } from '../data/island'

export type Road = { points: readonly Point[]; width: number; surface: 'street' | 'trail' }
export type Region = Point & { name: string, label?: Point }
export type Building = { x: number, z: number, w: number, d: number }
type Extras = {
  land?: Land | undefined
  buildings?: readonly Building[] | undefined
  sights?: readonly (Point & { id: string })[] | undefined
  brooks?: readonly (readonly Point[])[] | undefined
  ponds?: readonly (readonly Point[])[] | undefined
  regions?: readonly Region[] | undefined
  // Drawn from the start but out of sight until each one opens.
  shortcuts?: readonly { id: string, road: Road }[] | undefined
}

// One drawing of 200 by 200 for the whole valley. The small map looks at a piece of it from closer,
// so pins and letters live in groups of class `pin`, which every map draws at its own size.
export function chart(roads: readonly Road[], places: readonly Point[], { land, buildings = [], sights = [], brooks = [], ponds = [], regions = [], shortcuts = [] }: Extras = {}) {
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
  const width = (road: Road) => Math.max(road.surface === 'trail' ? .9 : 1.45, road.width * scale), rim = Math.min(1.6, 3.6 * scale)
  // Layer by layer, not road by road: an outline drawn late would cut the road it joins.
  const paths = [...roads.map(road => ({ road, id: '' })), ...shortcuts].map(({ road, id }) => ({ ...road, id, wide: width(road), path: road.points.map(project).join(' ') }))
  const layer = (surface: Road['surface'], stroke: string, size: (wide: number) => number, more = '') => paths.filter(o => o.surface === surface)
    .map(o => `<polyline points="${o.path}" stroke="${stroke}" stroke-width="${size(o.wide)}"${more}${o.id ? ` data-shortcut="${o.id}" visibility="hidden"` : ''}/>`).join('')
  // GTA / modern vector atlas road hierarchy: crisp dark-slate casings with clean light-gray streets and warm tan dirt roads.
  const lines = layer('trail', '#78684a', wide => wide + rim * .85) + layer('street', '#3a4956', wide => wide + rim * 1.15)
    + layer('trail', '#e6d2a0', wide => wide)
    + layer('trail', '#7e5a2e', wide => Math.min(2.2, wide * .34), ` stroke-dasharray="${3.8 * scale} ${6.2 * scale}"`)
    + layer('street', '#f1f4f7', wide => wide)
  const water = brooks.map(line => `<polyline class="brook" points="${line.map(project).join(' ')}" stroke="#236b92" stroke-width="${Math.min(3.4, 4.6 * scale)}"/>`
    + `<polyline class="brook" points="${line.map(project).join(' ')}" stroke="#4fc0dc" stroke-width="${Math.min(2.3, 3.1 * scale)}"/>`).join('')
    + ponds.map(line => `<polygon points="${line.map(project).join(' ')}" fill="#3595be" stroke="#76d3e3" stroke-width="${Math.min(2.8, 4.2 * scale)}"/>`
      + `<polygon points="${line.map(project).join(' ')}" fill="#2b84ae" stroke="#efe09c" stroke-width="${Math.min(1.1, 1.8 * scale)}"/>`).join('')
  const blocks = buildings.map(b => {
    const cx = 100 + (b.x - x.center) * scale, cy = 100 + (b.z - z.center) * scale
    const bw = Math.max(.75, b.w * 2 * scale), bd = Math.max(.75, b.d * 2 * scale)
    return `<rect x="${(cx - bw / 2).toFixed(2)}" y="${(cy - bd / 2).toFixed(2)}" width="${bw.toFixed(2)}" height="${bd.toFixed(2)}" rx=".22"/>`
  }).join('')
  const lake = 100 + (-32 - z.center) * scale
  const relief = land && createRelief(land, { x: x.center, z: z.center }, 200 / scale)
  const playa = [
    ...Array.from({ length: 29 }, (_, i) => coast(-.68 + i * 1.36 / 28, 0)),
    ...Array.from({ length: 29 }, (_, i) => coast(.68 - i * 1.36 / 28, 82 * Math.cos(.68 - i * 1.36 / 28) ** 1.8 + 8)),
  ]
  const islandPoly = shoreline.map(project).join(' ')
  // Cartographic coordinate grid extending into the surrounding ocean for widescreen fullscreen panning.
  const grid = Array.from({ length: 25 }, (_, i) => {
    const p = -140 + i * 20
    return `<line x1="${p}" y1="-160" x2="${p}" y2="360"/><line x1="-160" y1="${p}" x2="360" y2="${p}"/>`
  }).join('')
  // Subtle geographic landmark icons.
  const glyphs = land ? [
    `<g transform="translate(${project({ x: -335, z: 785 })})"><path d="M0 -3.6L3.6 2.8H-3.6Z" fill="#ffffff" stroke="#1e3c52" stroke-width=".75"/><text y="6.6" text-anchor="middle" fill="#ffffff" stroke="#10283c" stroke-width=".85" paint-order="stroke" font-size="2.8" font-weight="800" font-family="system-ui,sans-serif">145 m</text></g>`,
    `<g transform="translate(${project({ x: -190, z: 865 })})"><path d="M-2.8 2.4L-1 -2.2H1L2.8 2.4Z" fill="#4b5563" stroke="#ffffff" stroke-width=".45"/><circle cy="-2.4" r="1.05" fill="#f97316"/></g>`,
    `<g transform="translate(${project({ x: -344, z: -22 })})"><path d="M-1 2.4L-.65 -2.4H.65L1 2.4Z" fill="#ffffff" stroke="#b91c1c" stroke-width=".55"/><circle cy="-2.8" r="1" fill="#fde047"/></g>`,
    `<g transform="translate(${project({ x: 196, z: 824 })})"><path d="M-2 -2L2 2M-2 2L2 -2" stroke="#dc2626" stroke-width=".8"/><circle r="1.15" fill="#ffffff" stroke="#4b5563" stroke-width=".45"/></g>`,
    `<g transform="translate(${project({ x: 386, z: -18 })})"><path d="M0 -2.1V2.1M-1.7 0H1.7M-1.9 1Q0 2.8 1.9 1" fill="none" stroke="#ffffff" stroke-width=".7" stroke-linecap="round"/></g>`,
  ].join('') : ''
  return {
    svg: `<svg viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <linearGradient id="lake-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1b5286"/>
          <stop offset="55%" stop-color="#22629b"/>
          <stop offset="86%" stop-color="#2c7cb4"/>
          <stop offset="100%" stop-color="#3fa3c7"/>
        </linearGradient>
        <linearGradient id="edge-l" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#8eb86a" stop-opacity="1"/>
          <stop offset="100%" stop-color="#8eb86a" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="edge-r" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#8eb86a" stop-opacity="0"/>
          <stop offset="100%" stop-color="#8eb86a" stop-opacity="1"/>
        </linearGradient>
      </defs>
      <rect x="-260" y="-260" width="720" height="720" fill="#1e578c"/>
      <rect x="-260" y="${lake.toFixed(2)}" width="720" height="520" fill="#8eb86a"/>
      <rect width="200" height="200" fill="#a8ce7a"/>
      ${relief?.svg ?? ''}
      <rect x="0" y="${lake.toFixed(2)}" width="14" height="${(200 - lake).toFixed(2)}" fill="url(#edge-l)"/>
      <rect x="186" y="${lake.toFixed(2)}" width="14" height="${(200 - lake).toFixed(2)}" fill="url(#edge-r)"/>
      <g transform="translate(0 ${lake})">
        <path fill="url(#lake-grad)" d="M-260 -260H460V0H-260Z"/>
        <path stroke="#3592ba" fill="none" stroke-width="${Math.min(12, 22 * scale)}" opacity=".55" d="M-260 -1H460"/>
        <path stroke="#63c7dc" fill="none" stroke-width="${Math.min(5.2, 9.5 * scale)}" opacity=".72" d="M-260 0H460"/>
        <path stroke="#a9eaf0" fill="none" stroke-width="${Math.min(1.8, 3.2 * scale)}" d="M-260 .4H460"/>
      </g>
      <polygon points="${islandPoly}" fill="none" stroke="#2d84b3" stroke-width="${32 * scale}" stroke-linejoin="round" opacity=".58"/>
      <polygon points="${islandPoly}" fill="none" stroke="#4eb5d2" stroke-width="${18 * scale}" stroke-linejoin="round" opacity=".78"/>
      <polygon points="${islandPoly}" fill="none" stroke="#8de0eb" stroke-width="${10 * scale}" stroke-linejoin="round"/>
      <polygon points="${islandPoly}" fill="#a8ce7a" stroke="#efe09c" stroke-width="${6.5 * scale}" stroke-linejoin="round"/>
      <polygon points="${playa.map(project).join(' ')}" fill="#efe09c"/>
      <g stroke="rgba(255,255,255,.09)" stroke-width=".26">${grid}</g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${water}</g>
      <g fill="#dde2e7" stroke="#6f7e8a" stroke-width=".22">${blocks}</g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${lines}</g>
      <g class="geo-glyphs">${glyphs}</g>
      ${regions.map(p => `<text class="region" transform="translate(${project(p.label ?? p)})" text-anchor="middle">${p.name}</text>`).join('')}
      ${sights.map(p => `<g class="sight" data-sight="${p.id}" transform="translate(${project(p)})"><g class="pin"><circle r="4.6"/><path d="M0 -2.4L.7 -.75L2.4 -.55L1.1 .55L1.5 2.2L0 1.3L-1.5 2.2L-1.1 .55L-2.4 -.55L-.7 -.75Z"/></g></g>`).join('')}
      <g class="goal" visibility="hidden"><g class="pin"><circle class="goal-ring" r="16" fill="none" stroke="#ff5252" stroke-width="2.2" opacity=".65"/><circle r="11" fill="#ef4444" stroke="white" stroke-width="2.6"/><circle r="4" fill="white"/></g></g>
      <polyline class="route-line" visibility="hidden" fill="none" stroke="#00e0ff" stroke-width="${Math.max(1.5, 4.4 * scale)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${5 * scale} ${3.2 * scale}"/>
      <g class="custom-pin" visibility="hidden"><g class="pin"><circle class="goal-ring" r="14.5" fill="none" stroke="#00d4ff" stroke-width="2.2" opacity=".75"/><circle r="9.2" fill="#0ea5e9" stroke="white" stroke-width="2.4"/><circle r="3.4" fill="white"/></g></g>
      <g class="player"><g class="pin"><circle r="13.5" fill="rgba(255,90,54,.24)"/><path d="M0 -12.5L9.5 9.5L0 5L-9.5 9.5Z" fill="#ff5a36" stroke="white" stroke-width="2.6" stroke-linejoin="round"/></g></g>
    </svg>`,
    scale,
    at: (point: Point) => [100 + (point.x - x.center) * scale, 100 + (point.z - z.center) * scale] as const,
    unproject: (sx: number, sy: number): Point => ({ x: x.center + (sx - 100) / scale, z: z.center + (sy - 100) / scale }),
    polyline: (pts: readonly Point[]) => pts.map(project).join(' '),
    marker: (point: Point) => `translate(${project(point)})`,
    player: (pose: Pose) => `translate(${project(pose)}) rotate(${pose.yaw * 180 / Math.PI})`,
    // Works on the hills for a few milliseconds. Once they are ready, hands over their picture.
    refine: (budget: number, done: (picture: string) => void) => relief?.refine(budget, done),
  }
}
