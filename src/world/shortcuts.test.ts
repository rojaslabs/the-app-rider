import { InstancedMesh } from 'three'
import { afterEach, expect, it } from 'vitest'
import type { Point } from '../core/contracts'
import { shortcuts, workshop } from '../data/shortcuts'
import { gateways, postsOf } from './gateways'
import { groundHeight, height } from './relief'
import { roadsNear, routes, townRoad } from './roads'
import { createGates } from './shortcuts'
import { closed, roads, terrain } from './terrain'

afterEach(() => { closed.length = 0 })
const names = new Set(shortcuts.map(o => o.id))
const calm = () => .5
const wayOf = (id: string) => routes.find(r => r.name === id)!
const list = gateways.map(gate => [gate.id, gate] as const)

it('names one shortcut in each part of the valley, in few words', () => {
  expect(new Set(shortcuts.map(o => o.name)).size).toBe(4)
  for (const text of [workshop.text, ...shortcuts.map(o => o.note)]) expect(text.length, text).toBeLessThanOrEqual(90)
})

// Metres between two points of the road network, along the lines of its roads.
type Node = Point & { road: number, links: [number, number][] }
function network() {
  const nodes: Node[] = [], squares = new Map<string, number[]>(), square = (i: number, j: number) => `${i},${j}`, wide = 3
  const tie = (i: number, j: number) => { const l = Math.hypot(nodes[i]!.x - nodes[j]!.x, nodes[i]!.z - nodes[j]!.z); nodes[i]!.links.push([j, l]); nodes[j]!.links.push([i, l]) }
  roads.forEach(({ points }, road) => {
    if (names.has(routes[road - 2]?.name ?? '')) return
    let last = -1
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!, b = points[i]!, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z)))
      for (let k = i > 1 ? 1 : 0; k <= n; k++) {
        const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n, id = nodes.push({ x, z, road, links: [] }) - 1
        if (last >= 0) tie(last, id)
        last = id
        const key = square(Math.floor(x / wide), Math.floor(z / wide)), list = squares.get(key)
        // Roads that touch let a rider change from one to the other.
        for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const other of squares.get(square(Math.floor(x / wide) + u, Math.floor(z / wide) + v)) ?? [])
          if (nodes[other]!.road !== road && Math.hypot(nodes[other]!.x - x, nodes[other]!.z - z) < 1.2) tie(other, id)
        if (list) list.push(id)
        else squares.set(key, [id])
      }
    }
  })
  return nodes
}
const nodes = network()
function journey(from: Point, to: Point) {
  const near = (p: Point) => nodes.reduce((best, o, i) => Math.hypot(o.x - p.x, o.z - p.z) < Math.hypot(nodes[best]!.x - p.x, nodes[best]!.z - p.z) ? i : best, 0)
  const start = near(from), goal = near(to), far = nodes.map(() => Infinity), open = new Set([start])
  far[start] = 0
  while (open.size) {
    let at = -1
    for (const i of open) if (at < 0 || far[i]! < far[at]!) at = i
    if (at === goal) return far[at]!
    open.delete(at)
    for (const [next, l] of nodes[at]!.links) if (far[at]! + l < far[next]!) { far[next] = far[at]! + l; open.add(next) }
  }
  return Infinity
}

it.each(list)('%s saves at least 30 % of the way between two roads', id => {
  const { points, length } = wayOf(id), around = journey(points[0]!, points.at(-1)!)
  expect(around).toBeLessThan(Infinity)
  expect(1 - length / around).toBeGreaterThanOrEqual(.3)
})

it.each(list)('%s has a straight and even run-up on both sides of its gate', (id, gate) => {
  const ux = Math.sin(gate.yaw), uz = -Math.cos(gate.yaw), { width } = wayOf(id)
  for (const side of [-1, 1]) for (let d = 0; d < 25; d++) {
    const p = { x: gate.x + ux * side * d, z: gate.z + uz * side * d }, next = { x: p.x + ux * side, z: p.z + uz * side }
    expect(roadsNear(p).find(hit => hit.route.name === id)!.distance, `${d} m`).toBeLessThan(.5)
    // Uphill towards the gate, over one metre.
    expect(height(p) - height(next)).toBeLessThan(.16)
    expect(terrain.resolve(next, p, .45 + width / 4).blocked).toBe(false)
  }
})

const fenced = shortcuts.flatMap(({ id, barrier }) => barrier ? barrier.sides.map((line, side) => [id, side, line] as const) : [])
it.each(list.filter(([id]) => fenced.every(o => o[0] !== id)))('nobody gets around the gate of %s', (id, gate) => {
  const right = { x: Math.cos(gate.yaw), z: Math.sin(gate.yaw) }, ahead = { x: Math.sin(gate.yaw), z: -Math.cos(gate.yaw) }
  const step = .3, thin = .3, start = { x: gate.x - ahead.x * 1.2, z: gate.z - ahead.z * 1.2 }
  // Everywhere that can be reached without going back to a street.
  function crossed() {
    const seen = new Set(['0,0']), queue: [number, number][] = [[0, 0]]
    while (queue.length) {
      const [i, j] = queue.pop()!, at = (i: number, j: number) => ({ x: start.x + (right.x * i + ahead.x * j) * step, z: start.z + (right.z * i + ahead.z * j) * step }), p = at(i, j)
      if (Math.abs(i * step) < 1 && j * step > 2.2) return true
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const key = `${i + u},${j + v}`, next = at(i + u, j + v)
        if (seen.has(key) || townRoad(next) <= 5 || Math.hypot(next.x - gate.x, next.z - gate.z) > 60) continue
        if (terrain.resolve(p, next, thin).blocked) continue
        seen.add(key)
        queue.push([i + u, j + v])
      }
    }
    return false
  }
  expect(crossed(), 'open').toBe(true)
  closed.push(gate)
  expect(crossed(), 'closed').toBe(false)
})

// In the open country it is a long barrier that closes the way.
it.each(fenced)('nothing gets through the barrier of %s, side %d, nor around it nearby', (id, _side, line) => {
  const gate = gateways.find(o => o.id === id)!, posts = postsOf(gate), thin = .3
  closed.push(gate)
  // From the middle of the gate, so that the post is part of it.
  const corners = [[gate.x, gate.z], ...line] as const
  let tried = 0
  for (let i = 1; i < corners.length; i++) {
    const [ax, az] = corners[i - 1]!, [bx, bz] = corners[i]!, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l
    // The very tip can be rounded, of course.
    for (let d = 0; d < l - (i === corners.length - 1 ? 1.5 : 0); d += .2) for (const way of [-1, 1]) {
      const p = { x: ax + ux * d, z: az + uz * d }, off = 3 * way, from = { x: p.x - uz * off, z: p.z + ux * off }, to = { x: p.x + uz * off, z: p.z - ux * off }
      const { position, blocked } = terrain.resolve(from, to, thin)
      // It may slide along, but always on its own side.
      expect(blocked, `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(true)
      expect(((position.x - p.x) * -uz + (position.z - p.z) * ux) * way, `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeGreaterThan(0)
      tried++
    }
  }
  expect(tried).toBeGreaterThan(200)
  expect(posts).toHaveLength(2)
  // It ends far from the gate, or at the road, where there is no shortcut left to take.
  const [x, z] = line.at(-1)!, street = Math.min(...roadsNear({ x, z }).filter(o => o.route.surface === 'street').map(o => o.distance - o.route.width / 2))
  expect(Math.hypot(x - gate.x, z - gate.z) >= 60 || street < 6).toBe(true)
})

it.each(list)('the stripe of %s can be seen from the main road', (id, gate) => {
  const { points } = wayOf(id), stripe = { ...gate, y: height(gate) + 1.1 }
  const ends = [points[0]!, points.at(-1)!].filter(end => townRoad(end) <= 5 || roadsNear(end).some(o => o.route.surface === 'street' && o.distance < 5))
  expect(ends.length).toBeGreaterThan(0)
  for (const end of ends) {
    expect(Math.hypot(end.x - gate.x, end.z - gate.z)).toBeLessThan(75)
    const eye = height(end) + 1.7
    for (let t = .02; t < .98; t += .02) {
      const p = { x: end.x + (stripe.x - end.x) * t, z: end.z + (stripe.z - end.z) * t }
      expect(eye + (stripe.y - eye) * t).toBeGreaterThan(groundHeight(p) + .05)
      expect(terrain.resolve(p, p, .3).blocked).toBe(false)
    }
  }
})

it('closes no road that was there before, and stays out of the way of a brave rider', () => {
  const gates = createGates(terrain, new Set(), calm)
  expect(closed).toHaveLength(gateways.length)
  for (const route of routes) if (!names.has(route.name)) for (let i = 1; i < route.points.length; i++) expect(terrain.resolve(route.points[i - 1]!, route.points[i]!, .45).blocked).toBe(false)
  for (const gate of gateways) for (const way of [-1, 1]) {
    const from = { x: gate.x - Math.sin(gate.yaw) * way * 8, z: gate.z + Math.cos(gate.yaw) * way * 8 }, to = { x: gate.x + Math.sin(gate.yaw) * way * 2, z: gate.z - Math.cos(gate.yaw) * way * 2 }
    // The bicycle does not brace for it, but it does not go through either.
    expect(terrain.ahead!(from, gate.yaw + (way < 0 ? Math.PI : 0), 0, 9)).toBeUndefined()
    const { blocked, position } = terrain.resolve(from, to, .45)
    expect(blocked).toBe(true)
    expect(Math.hypot(position.x - gate.x, position.z - gate.z)).toBeCloseTo(.52, 0)
  }
  gates.dispose()
})

it.each(list.flatMap(([id, gate]) => [1, -1].map(way => [id, way, gate] as const)))('%s breaks in twelve pieces at most, that end beside the way and go once nobody looks (%d)', (_id, way, gate) => {
  const gates = createGates(terrain, new Set(), calm), { x, z, yaw, id } = gate, n = gateways.indexOf(gate)
  const at = (p: Point) => ({ aside: (p.x - x) * Math.cos(yaw) + (p.z - z) * Math.sin(yaw), on: ((p.x - x) * Math.sin(yaw) - (p.z - z) * Math.cos(yaw)) * way })
  const planks: InstancedMesh[] = []
  gates.root.children.filter(o => o.name === 'gate')[n]!.traverse(o => { if (o instanceof InstancedMesh) planks.push(o) })
  expect(planks.reduce((sum, o) => sum + o.count, 0)).toBeLessThanOrEqual(12)
  gates.smash(id, { speed: 6, way, aside: .2 })
  expect(closed).not.toContain(gate)
  expect(terrain.resolve({ x: x - Math.sin(yaw) * 3, z: z + Math.cos(yaw) * 3 }, { x: x + Math.sin(yaw) * 3, z: z - Math.cos(yaw) * 3 }, .45).blocked).toBe(false)
  const named: (string | undefined)[] = []
  for (let t = 0; t < 6; t += 1 / 60) named.push(gates.update(1 / 60, t, { x, z: z - 6 }))
  expect(named.filter(Boolean)).toEqual([id])
  const pieces = gates.pieces(id).map(at)
  // They flew ahead and left the middle free.
  expect(pieces.reduce((sum, p) => sum + p.on, 0) / pieces.length).toBeGreaterThan(1.5)
  for (const [i, p] of gates.pieces(id).entries()) {
    expect(Math.abs(pieces[i]!.aside)).toBeGreaterThan(wayOf(id).width / 2 + .9)
    expect(p.y - terrain.height(p)).toBeLessThan(.25)
  }
  expect(planks.every(o => o.visible)).toBe(true)
  gates.update(1 / 60, 7, { x, z: z - 60 })
  expect(planks.some(o => o.visible)).toBe(false)
  gates.dispose()
})

it('finds an open gate already gone, with its posts and its name', () => {
  const [gate] = gateways, gates = createGates(terrain, new Set([gate!.id]), calm)
  expect(closed).not.toContain(gate)
  gates.update(1 / 60, 0, gate!)
  const group = gates.root.getObjectByName('gate')!
  expect(group.getObjectByName('board')!.visible).toBe(false)
  expect(group.getObjectByName('frame')!.visible).toBe(true)
  for (const post of postsOf(gate!)) expect(terrain.resolve(post, post, .1).blocked).toBe(true)
  gates.dispose()
})
