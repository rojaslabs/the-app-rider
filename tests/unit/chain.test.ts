import { afterEach, expect, it, vi } from 'vitest'
import { Bus } from '../../src/core/bus'
import type { Point } from '../../src/core/contracts'
import { orders } from '../../src/data'
import { arrival, createGameplay, createStorage } from '../../src/gameplay'
import { createDriver } from '../../src/vehicles'
import { destination } from '../../src/waypoint'
import { places } from '../../src/world/places'
import { roads, terrain } from '../../src/world/terrain'

afterEach(() => { vi.unstubAllGlobals() })

const span = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
// The road network as points to ride through, joined along each road and wherever two of them meet.
const nodes = roads.flatMap(({ points }, r) => points.flatMap((a, i) => {
  const b = points[i + 1] ?? a, steps = Math.max(1, Math.ceil(span(a, b) / 3))
  return Array.from({ length: steps }, (_, k) => ({ x: a.x + (b.x - a.x) * k / steps, z: a.z + (b.z - a.z) * k / steps, r }))
}))
const cells = new Map<string, number[]>(), cell = (x: number, z: number) => `${Math.floor(x / 6)},${Math.floor(z / 6)}`
nodes.forEach((p, n) => { const key = cell(p.x, p.z); cells.set(key, [...cells.get(key) ?? [], n]) })
const beside = (p: Point) => [-6, 0, 6].flatMap(dx => [-6, 0, 6].flatMap(dz => cells.get(cell(p.x + dx, p.z + dz)) ?? []))
const next = nodes.map((p, n) => [
  ...[n - 1, n + 1].filter(m => nodes[m]?.r === p.r),
  ...beside(p).filter(m => nodes[m]!.r !== p.r && span(p, nodes[m]!) < 6),
])
function way(from: Point, to: Point) {
  const closest = (p: Point) => nodes.reduce((best, q, n) => span(p, q) < span(p, nodes[best]!) ? n : best, 0)
  const first = closest(from), last = closest(to), cost = new Map([[first, 0]]), back = new Map<number, number>(), queue = new Set([first])
  while (queue.size) {
    let at = -1
    for (const n of queue) if (at < 0 || cost.get(n)! < cost.get(at)!) at = n
    if (at === last) break
    queue.delete(at)
    for (const n of next[at]!) {
      const total = cost.get(at)! + span(nodes[at]!, nodes[n]!)
      if (total >= (cost.get(n) ?? Infinity)) continue
      cost.set(n, total)
      back.set(n, at)
      queue.add(n)
    }
  }
  const path: Point[] = [to]
  for (let n: number | undefined = last; n !== undefined; n = back.get(n)) path.unshift(nodes[n]!)
  return path
}

it('rides the whole chain on the real roads, reloading between legs', () => {
  const memory = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => memory.get(key) ?? null, setItem: memory.set.bind(memory) })
  const legs: { to: string, metres: number, seconds: number, knocks: number }[] = []
  for (const order of orders) for (const phase of ['pickup', 'delivery'] as const) {
    // A new page each time: rider, load and order come back from the save.
    const bus = new Bus()
    let knocks = 0
    bus.on('collision', () => knocks++)
    const game = createGameplay(bus, places, createStorage(), () => arrival(driver.feedback?.cargo))
    const driver = createDriver(game.state.pose, bus)
    if (phase === 'pickup') game.dispatch({ type: 'accept', orderId: order.id })
    else driver.carry(order.cargo)
    expect(game.state.mission).toEqual({ phase, orderId: order.id })
    const goal = destination(game.state.mission, orders, places)!, path = way(game.state.pose, goal.position)
    // Nobody hurries with a cake on the rack.
    const cruise = phase === 'delivery' && order.cargo === 'delicate' ? 5 : 7
    let along = 0, metres = 0, t = 0
    for (; t < 400 && game.state.mission.phase === phase; t += .04) {
      const { pose } = game.state, left = span(pose, goal.position)
      while (along < path.length - 1 && span(path[along]!, pose) < 5) along++
      const aim = path[along]!, turn = Math.atan2(aim.x - pose.x, pose.z - aim.z) - pose.yaw, off = Math.atan2(Math.sin(turn), Math.cos(turn))
      const inside = left < goal.radius - 1, fast = pose.speed > (Math.abs(off) > .5 ? 2.5 : left < 14 ? 3 : cruise)
      game.updatePose(driver.step(.04, { throttle: inside || fast ? 0 : 1, steer: Math.max(-1, Math.min(1, 2 * off)), brake: inside || pose.speed > 9 || (fast && Math.abs(off) > .9) }, terrain))
      metres += span(pose, game.state.pose)
      if (inside) game.dispatch({ type: 'interact' })
    }
    legs.push({ to: goal.id, metres: Math.round(metres), seconds: Math.round(t), knocks })
    expect(game.state.mission.phase, JSON.stringify(legs)).not.toBe(phase)
  }
  const { completed, results } = createGameplay(new Bus(), places, createStorage()).state
  expect(completed).toEqual(orders.map(o => o.id))
  // Ridden gently, even the cake arrives whole.
  expect(new Set(Object.values(results)), JSON.stringify(legs)).toEqual(new Set(['perfect']))
  expect(legs.reduce((sum, leg) => sum + leg.knocks, 0), JSON.stringify(legs)).toBe(0)
}, 90_000)
