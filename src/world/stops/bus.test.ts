import { expect, it } from 'vitest'
import { fleet } from '../fleet'
import { offAsphalt } from '../junctions'
import { nearWater } from '../pools'
import { height } from '../relief'
import { roadsNear } from '../roads'
import { terrain } from '../terrain'
import { busStops, halts } from './bus'

it('puts a stop on both sides of the road, level, straight and away from every junction', () => {
  expect(halts.length).toBeGreaterThanOrEqual(10)
  for (const { route, s, way, x, z, text } of halts) {
    const hit = roadsNear({ x, z }).find(o => o.route === route)!
    // On the right of whoever arrives.
    expect(Math.sign(hit.side), text).toBe(way)
    const half = fleet.bus.length / 2, around = route.points.filter(p => Math.abs(p.s - s) < half + 6)
    for (const p of around) for (const o of roadsNear(p)) if (o.route !== route) expect(o.distance - o.route.width / 2, `${text} ${o.route.name}`).toBeGreaterThan(5)
    const [first, last] = [around[0]!, around.at(-1)!]
    expect(Math.abs(last.y - first.y) / (last.s - first.s), text).toBeLessThan(.05)
    expect(nearWater({ x, z }, 1.5)).toBe(false)
  }
})

it('leaves room to walk around it and to ride past', () => {
  busStops.forEach(({ x, z, bodies }, i) => {
    const o = halts[i]!, p = o.route.points.reduce((a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)
    for (const b of bodies) {
      expect(offAsphalt(b) - b.r).toBeGreaterThan(.5)
      expect(Math.abs(height(b) - p.y), o.text).toBeLessThan(.8)
    }
    // From the road to the shelter and along the edge of the asphalt.
    const reach = terrain.resolve(p, { x, z }, .45).position
    expect(Math.hypot(reach.x - x, reach.z - z), o.text).toBeLessThan(1)
  })
})
