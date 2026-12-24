import { bounds } from './landform'
import { curb, height, tooSteep } from './relief'
import { roadAt, roadsNear, routes, townRoad, type Road } from './roads'
import { walls } from './blockers'
import { rail } from './parapet'
import { obstacles } from './layout'
import type { Point, Terrain, Vehicle } from '../core/contracts'

export type { Road } from './roads'
// Round bodies in motion, such as traffic, that stop a rider like any other obstacle.
export const movers: { x: number, z: number, r: number }[] = []
export const roads: readonly Road[] = [
  { surface: 'street', width: 10, points: [
    { x: 0, z: 40 }, { x: 0, z: -24 }, { x: 44, z: -24 },
    { x: 44, z: 40 }, { x: 0, z: 40 },
  ] },
  { surface: 'trail', width: 5, points: [{ x: 0, z: 6 }, { x: 24, z: -24 }] },
  ...routes,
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

const touching = (p: Point, radius: number) => movers.some(o => Math.hypot(p.x - o.x, p.z - o.z) < radius + o.r - 1e-8)

// Keeps a rider inside the map, on land or on the deck of the bridge.
function ashore(p: Point, radius: number): Point {
  let x = Math.max(bounds.west + radius, Math.min(bounds.east - radius, p.x))
  let z = Math.min(bounds.south - radius, p.z)
  if (z < bounds.north + radius) {
    // Past the shoreline only the bridge deck carries a rider, between its railings.
    const hit = roadAt({ x, z }, 12)
    const limit = hit ? hit.route.width / 2 - radius - .1 : 0
    if (!hit || hit.distance > limit) {
      const shore = bounds.north + radius
      if (hit && hit.distance - limit < shore - z) {
        x = hit.x + (x - hit.x) * limit / hit.distance
        z = hit.z + (z - hit.z) * limit / hit.distance
      } else z = shore
    }
  }
  return x === p.x && z === p.z ? p : { x, z }
}

function projectBike(p: Point, radius: number, passing = false): Point {
  let { x, z } = ashore(p, radius)
  if (!passing) for (const o of movers) {
    const limit = radius + o.r, distance = Math.hypot(x - o.x, z - o.z)
    if (distance >= limit - 1e-8 || !distance) continue
    x = o.x + (x - o.x) * limit / distance
    z = o.z + (z - o.z) * limit / distance
  }
  for (const o of obstacles) {
    const limit = radius + o.r
    if (Math.abs(x - o.x) >= o.w + limit || Math.abs(z - o.z) >= o.d + limit) continue
    const dx = x - Math.max(o.x - o.w, Math.min(o.x + o.w, x))
    const dz = z - Math.max(o.z - o.d, Math.min(o.z + o.d, z))
    const distance = Math.hypot(dx, dz)
    if (distance === 0) return { x: Infinity, z: Infinity }
    if (distance < limit - 1e-8) {
      x += dx * (limit / distance - 1)
      z += dz * (limit / distance - 1)
    }
  }
  return x === p.x && z === p.z ? p : { x, z }
}

const streets = segments.filter(s => s.surface === 'street')

// Anything long enough to run along. Trunks, posts and cars are left out: a rider dodges those.
const edges = [...walls, ...obstacles.filter(o => o.long), ...rail.map(({ x, z }) => ({ x, z, w: 0, d: 0, r: .16 }))]
const stride = .2, probe = Math.PI / 12
function lookAhead(from: Point, yaw: number, bend: number, reach: number, vehicle: Vehicle) {
  const radius = .45
  const near = edges.filter(o => Math.abs(o.x - from.x) < o.w + reach + 2 && Math.abs(o.z - from.z) < o.d + reach + 2)
  const open = (p: Point) => vehicle === 'bike'
    ? ashore(p, radius) === p && !tooSteep(p) && !near.some(o =>
      Math.hypot(Math.max(0, Math.abs(p.x - o.x) - o.w), Math.max(0, Math.abs(p.z - o.z) - o.d)) < radius + o.r)
    : townRoad(p) + radius <= 5 || [...roadsNear(p)].some(hit => hit.route.surface === 'street' && hit.distance + radius <= hit.route.width / 2)
  if (!open(from)) return
  let p = from, way = yaw
  for (let distance = 0; distance < reach; distance += stride) {
    way += bend * stride
    const next = { x: p.x + Math.sin(way) * stride, z: p.z - Math.cos(way) * stride }
    if (open(next)) { p = next; continue }
    let free = 0
    for (let part = .5; part > .1; part /= 2)
      if (open({ x: p.x + (next.x - p.x) * (free + part), z: p.z + (next.z - p.z) * (free + part) })) free += part
    distance += free * stride
    // The smallest turn that leaves a clear way along the edge.
    const clear = (turn: number) => [.3, .6, .9, 1.2].every(d => open({ x: p.x + Math.sin(way + turn) * d, z: p.z - Math.cos(way + turn) * d }))
    const first = bend < 0 ? -1 : 1
    for (let k = 1; k <= 8; k++) for (const side of [first, -first]) if (clear(k * probe * side)) return { distance, turn: k * probe * side }
    return { distance, turn: first * Math.PI / 2 }
  }
}

export const terrain: Terrain = {
  // Wheels and feet rest on top of the pavement.
  height: p => height(p) + curb(p),
  surface: p => segments.slice(0, 5).find(s => s.offset(p).distance <= s.width / 2)?.surface
    ?? roadAt(p, 0)?.route.surface ?? 'offroad',
  resolve(from, to, radius, vehicle) {
    const bike = vehicle === 'bike'
    // Whoever a car has already touched may ride out of it.
    const passing = touching(from, radius)
    // Rock walls stop a rider, unless an old saved game left them halfway up one.
    const stuck = bike && !!tooSteep(from)
    const valid = (p: Point) => bike ? projectBike(p, radius, passing) === p && (stuck || !tooSteep(p))
      : (passing || !touching(p, radius)) && streets.some(s => s.offset(p).distance + radius <= s.width / 2 + 1e-8)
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
      if (bike) {
        const wall = stuck ? undefined : tooSteep(next)
        let slide = projectBike(next, radius, passing)
        if (wall) {
          // Follow the foot of the wall, or its rim, easing away where it curves in.
          const into = dx * wall.x + dz * wall.z, away = Math.sign(into) || 1
          for (const ease of [0, .02, .06]) {
            slide = projectBike({ x: next.x - wall.x * (into + away * ease), z: next.z - wall.z * (into + away * ease) }, radius, passing)
            if (valid(slide)) break
          }
        }
        if (!valid(slide) || Math.hypot(slide.x - position.x, slide.z - position.z) < 1e-9) break
        position = slide
        continue
      }
      // Slide along the nearest edge that belongs to the current corridor.
      let best = Infinity
      let slide = position
      for (const lane of streets) {
        const limit = lane.width / 2 - radius
        if (lane.offset(position).distance > limit + 1e-8) continue
        const { x, z, distance } = lane.offset(next)
        const excess = distance - limit
        if (excess < best) {
          best = excess
          slide = excess > 0 ? { x: next.x - x * excess / distance, z: next.z - z * excess / distance } : position
        }
      }
      if (Math.hypot(slide.x - position.x, slide.z - position.z) < 1e-9) break
      position = slide
    }
    return { position, blocked }
  },
  ahead: lookAhead,
}
