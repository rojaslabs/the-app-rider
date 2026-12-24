import { Group } from 'three'
import type { Point } from '../core/contracts'
import { carKit, settle } from './cars'
import { ring } from './roads'
import { movers } from './terrain'

const cruise = 8.5, lane = 2.2, bodies = [-1.15, 0, 1.15] as const
const colours = ['#2f7f78', '#d9a13b', '#c9493b', '#e9e4d6', '#3f5f8a', '#6c4a63']
const total = ring.length

// Closest point of the ring, as metres travelled and metres to the right of its direction.
function along(p: Point) {
  let best = Infinity, s = 0, side = 0
  for (let i = 1; i < ring.points.length; i++) {
    const a = ring.points[i - 1]!, b = ring.points[i]!, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz)
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (l * l)))
    const d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t)
    if (d >= best) continue
    best = d
    s = a.s + l * t
    side = (-(p.x - a.x) * dz + (p.z - a.z) * dx) / l
  }
  return { s, side }
}
function spot(s: number, way: number) {
  const at = (s % total + total) % total, step = ring.points[1]!.s
  const i = Math.min(ring.points.length - 2, Math.floor(at / step))
  const a = ring.points[i]!, b = ring.points[i + 1]!, t = (at - a.s) / (b.s - a.s)
  // Blend directions so the cars do not turn in facets.
  const before = ring.points[i ? i - 1 : ring.points.length - 2]!, after = ring.points[i + 2 < ring.points.length ? i + 2 : 1]!
  const dx = (b.x - before.x) * (1 - t) + (after.x - a.x) * t, dz = (b.z - before.z) * (1 - t) + (after.z - a.z) * t
  const l = Math.hypot(dx, dz), ux = dx / l * way, uz = dz / l * way
  return { x: a.x + (b.x - a.x) * t - uz * lane, z: a.z + (b.z - a.z) * t + ux * lane, yaw: Math.atan2(ux, uz) }
}

// Cars keep to the right of the ring road, follow each other and wait behind the rider.
export function createTraffic(count = 6) {
  const root = new Group(), { build, lamps } = carKit()
  for (const [lamp, colour] of [[lamps.front, '#fff0c4'], [lamps.rear, '#ff2a1c']] as const) lamp.emissive.set(colour)
  const cars = Array.from({ length: count }, (_, i) => {
    const model = build(colours[i % colours.length]!), way = i % 2 ? 1 : -1
    root.add(model)
    const body = bodies.map(() => ({ x: 0, z: 0, r: .95 }))
    movers.push(...body)
    return { model, way, s: total * i / count + 20, speed: cruise, body, waiting: 0 }
  })
  // Returns true on the frame somebody loses their patience.
  function update(dt: number, rider: Point, night: number) {
    const me = along(rider)
    const ahead = (s: number, from: number, way: number) => (((s - from) * way) % total + total) % total
    let honk = false
    for (const car of cars) {
      let gap = Infinity
      for (const other of cars) if (other !== car && other.way === car.way) gap = Math.min(gap, ahead(other.s, car.s, car.way) - 4.6)
      const off = me.side * car.way - lane
      const toRider = ahead(me.s, car.s, car.way)
      const blocked = Math.abs(off) < 2 && toRider > 1 && toRider < 30
      if (blocked) gap = Math.min(gap, toRider - 4)
      const goal = Math.min(cruise * (.86 + .07 * (car.s % 3)), Math.max(0, (gap - 1.2) * .75))
      car.speed += Math.max(-9 * dt, Math.min(2.2 * dt, goal - car.speed))
      car.waiting = blocked && car.speed < 1 ? car.waiting + dt : 0
      if (car.waiting > 3.5) { honk = true; car.waiting = -7 }
      car.s = ((car.s + car.way * car.speed * dt) % total + total) % total
      const { x, z, yaw } = spot(car.s, car.way)
      settle(car.model, x, z, yaw)
      bodies.forEach((d, i) => Object.assign(car.body[i]!, { x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d }))
    }
    lamps.front.emissiveIntensity = .15 + 2.2 * night
    lamps.rear.emissiveIntensity = .2 + 1.3 * night
    return honk
  }
  update(0, { x: 0, z: 0 }, 0)
  function dispose() {
    for (const { body } of cars) for (const b of body) movers.splice(movers.indexOf(b), 1)
  }
  return { root, cars, update, dispose }
}
