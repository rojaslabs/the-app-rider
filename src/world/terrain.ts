import { blockLine } from './block'
import { beachSlope, coast, inland, island } from '../data/island'
import { bodiesAt } from './bodies'
import { bounds, mysticLagoon, mysticLagoonAt } from './country'
import { cornerAt } from './junctions'
import { offshore, smooth } from './landform'
import { curb, height, tooSteep } from './relief'
import { footing } from './floors'
import { waterAt } from './water'
import { causeway, roadAt, routes, townRoad, type Road } from './roads'
import { walls } from './blockers'
import { rail } from './parapet'
import type { Gateway } from './gateways'
import { cars, obstacles } from './layout'
import { zonesNear } from './zones'
import type { Point, Terrain } from '../core/contracts'

export type { Road } from './roads'
// Round bodies in motion, such as traffic, that stop a rider like any other obstacle. The ones that are
// `alive` are people: they stay where they are and the rider brakes for them.
export type Mover = { x: number, z: number, r: number, alive?: boolean, velocity?: Point }
export const movers: Mover[] = []
// Gates of shortcuts that nobody has opened yet. They are not walls to brace for: `ahead` knows nothing
// about them, so the bicycle arrives at full speed.
export const closed: Gateway[] = []
const planks = .07 // half as thick as they feel
export const roads: readonly Road[] = [
  { surface: 'street', width: 10, points: [...blockLine(0), blockLine(0)[0]!] },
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

// Wheels go in up to the hubs, but not beside the quay, the landing stage or the piles of a bridge.
const wading = .42, quays = [[322, 454], [20, 28]] as const
function waterfront(x: number, z: number, deck: number) {
  const gap = Math.min(deck, ...quays.map(([a, b]) => Math.max(a - x, x - b)))
  return bounds.north + (Math.min(bounds.north, offshore(x, wading)) - bounds.north) * smooth((gap - 3) / 6)
}

// Keeps a rider inside the map, on land, in the shallows or on the deck of a bridge.
function ashore(p: Point, radius: number): Point {
  let x = Math.max(bounds.west + radius, Math.min(bounds.east - radius, p.x))
  let z = Math.min(bounds.south - radius, p.z)
  const rail = causeway.width / 2 - radius - .1
  if (z <= causeway.points[0]!.z && z >= island.landing && Math.abs(x - island.x) <= rail) return p
  if (Math.abs(z + 71) < 6 && Math.abs(x - island.x) < 12 && (cornerAt(p)?.rim ?? 1) < -radius - .1) return p
  if (z < -100) {
    const a = Math.atan2(z - island.z, x - island.x), margin = radius - .4 / beachSlope(a), shore = inland(x, z)
    if (shore >= margin) return p
    if (z >= island.landing && Math.abs(x - island.x) - rail < margin - shore)
      return { x: island.x + Math.sign(x - island.x) * rail, z }
    return coast(a, margin + .001)
  }
  if (z < bounds.north + radius) {
    // Past the shoreline only the bridge deck carries a rider, between its railings.
    const hit = roadAt({ x, z }, 12)
    const limit = hit ? hit.route.width / 2 - radius - .1 : 0
    const shore = waterfront(x, z, hit ? hit.distance - hit.route.width / 2 : Infinity) + radius
    if (z < shore && (!hit || hit.distance > limit)) {
      if (hit && hit.distance - limit < shore - z) {
        x = hit.x + (x - hit.x) * limit / hit.distance
        z = hit.z + (z - hit.z) * limit / hit.distance
      } else z = shore
    }
  }
  // Keep riders out of the deep centre of the Bosque Misterioso lagoon (shallow edge stays wadeable).
  if (Math.abs(x - mysticLagoon.x) < 42 && Math.abs(z - mysticLagoon.z) < 34) {
    const out = mysticLagoonAt(x, z), rim = .76
    if (out < rim) {
      const k = rim / Math.max(out, 1e-4)
      x = mysticLagoon.x + (x - mysticLagoon.x) * k
      z = mysticLagoon.z + (z - mysticLagoon.z) * k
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
  for (const o of closed) {
    const dx = x - o.x, dz = z - o.z, limit = radius + planks
    if (Math.abs(dx) + Math.abs(dz) > 10) continue
    const cos = Math.cos(o.yaw), sin = Math.sin(o.yaw), along = dx * cos + dz * sin, beside = Math.max(-o.half, Math.min(o.half, along))
    const ox = dx - cos * beside, oz = dz - sin * beside, distance = Math.hypot(ox, oz)
    if (!distance) return { x: Infinity, z: Infinity }
    if (distance >= limit - 1e-8) continue
    x += ox * (limit / distance - 1)
    z += oz * (limit / distance - 1)
  }
  for (const o of bodiesAt(p)) {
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

// The gravel path across the villa.
const shortcut = segments.find(s => s.surface === 'trail')!

// Parked cars use the same rounded outlines as the collision solver.
const parked = obstacles.filter(o => cars.some(([x, z]) => o.x === x && o.z === z))
const edges = [...walls, ...obstacles.filter(o => o.long), ...rail.map(({ x, z }) => ({ x, z, w: 0, d: 0, r: .16 }))]
const stride = .2, probe = Math.PI / 12
function lookAhead(from: Point, yaw: number, bend: number, reach: number) {
  const radius = .45
  const near = [...edges, ...zonesNear(from, reach + 2).flatMap(o => o.bodies.filter(b => b.solid || b.long))].filter(o => Math.abs(o.x - from.x) < o.w + reach + 2 && Math.abs(o.z - from.z) < o.d + reach + 2)
  const targets = movers.filter(o => (o.alive || o.velocity) && Math.hypot(o.x - from.x, o.z - from.z) < reach + (o.velocity ? 10 : 2))
  const carsNear = parked.filter(o => Math.abs(o.x - from.x) < reach + 3 && Math.abs(o.z - from.z) < reach + 3)
  const met = (p: Point) => targets.some(o => {
    // Let a vehicle driving away clear the lane, so the rider can still follow or tow.
    const v = o.velocity
    const lead = v ? Math.min(.55, Math.hypot(p.x - from.x, p.z - from.z) / 8) : 0
    return Math.hypot(p.x - o.x - (v?.x ?? 0) * lead, p.z - o.z - (v?.z ?? 0) * lead) < radius + o.r
  }) || carsNear.some(o => Math.hypot(Math.max(0, Math.abs(p.x - o.x) - o.w), Math.max(0, Math.abs(p.z - o.z) - o.d)) < radius + o.r)
  const open = (p: Point) => ashore(p, radius) === p && !tooSteep(p) && !met(p) && !near.some(o =>
      Math.hypot(Math.max(0, Math.abs(p.x - o.x) - o.w), Math.max(0, Math.abs(p.z - o.z) - o.d)) < radius + o.r)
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
    const alive = met(next) && { alive: true }
    // The smallest turn that leaves a clear way along the edge.
    const clear = (turn: number) => [.3, .6, .9, 1.2].every(d => open({ x: p.x + Math.sin(way + turn) * d, z: p.z - Math.cos(way + turn) * d }))
    const first = bend < 0 ? -1 : 1
    for (let k = 1; k <= 8; k++) for (const side of [first, -first]) if (clear(k * probe * side)) return { distance, turn: k * probe * side, ...alive }
    return { distance, turn: first * Math.PI / 2, ...alive }
  }
}

export const terrain: Terrain = {
  // Wheels and feet rest on top of the pavement.
  height: p => height(p) + curb(p),
  surface: p => (townRoad(p) <= 5 ? 'street' : shortcut.offset(p).distance <= shortcut.width / 2 ? 'trail' : undefined)
    ?? roadAt(p, 0)?.route.surface ?? ((cornerAt(p)?.rim ?? 1) <= 0 ? 'street' : 'offroad'),
  wade: p => waterAt(p)?.depth ?? 0,
  floor: p => footing(p, terrain.surface(p)),
  resolve(from, to, radius) {
    // Whoever a car has already touched may ride out of it.
    const passing = touching(from, radius)
    // Rock walls stop a rider, unless an old saved game left them halfway up one.
    const stuck = !!tooSteep(from)
    const valid = (p: Point) => projectBike(p, radius, passing) === p && (stuck || !tooSteep(p))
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
    }
    return { position, blocked }
  },
  ahead: lookAhead,
}
