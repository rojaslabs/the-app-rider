import type { Point } from '../core/contracts'

export type RouteRoad = {
  readonly points: readonly Point[]
  readonly surface: 'street' | 'trail'
}

type Edge = { to: number, cost: number }

// Builds a lightweight navigation graph from the valley road polylines and computes
// shortest paths (Dijkstra) between any two points in the world.
export function createRouter(roads: readonly RouteRoad[]) {
  const nodes: Point[] = []
  const edges: Edge[][] = []
  const cell = 12
  const buckets = new Map<string, number[]>()
  const key = (x: number, z: number) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`

  function addNode(p: Point): number {
    const id = nodes.length
    nodes.push({ x: p.x, z: p.z })
    edges.push([])
    const k = key(p.x, p.z)
    let list = buckets.get(k)
    if (!list) { list = []; buckets.set(k, list) }
    list.push(id)
    return id
  }

  function link(a: number, b: number, weight = 1) {
    if (a === b) return
    const pa = nodes[a]!, pb = nodes[b]!
    const d = Math.hypot(pb.x - pa.x, pb.z - pa.z) * weight
    edges[a]!.push({ to: b, cost: d })
    edges[b]!.push({ to: a, cost: d })
  }

  // Sample each road roughly every ~14 m to keep the graph fast (~700 nodes total).
  for (const road of roads) {
    if (road.points.length < 2) continue
    const factor = road.surface === 'street' ? 1 : 1.18
    let prev = addNode(road.points[0]!)
    let acc = 0
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1]!, b = road.points[i]!
      acc += Math.hypot(b.x - a.x, b.z - a.z)
      if (acc >= 14 || i === road.points.length - 1) {
        const cur = addNode(b)
        link(prev, cur, factor)
        prev = cur
        acc = 0
      }
    }
  }

  // Stitch nearby road intersections (within 8.5 m) so paths cross between routes smoothly.
  for (let i = 0; i < nodes.length; i++) {
    const p = nodes[i]!, cx = Math.floor(p.x / cell), cz = Math.floor(p.z / cell)
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const j of buckets.get(`${cx + dx},${cz + dz}`) ?? []) {
        if (j <= i) continue
        const q = nodes[j]!
        if (Math.hypot(q.x - p.x, q.z - p.z) <= 8.5) link(i, j, 1.05)
      }
    }
  }

  function nearest(p: Point): { id: number, dist: number } {
    let best = -1, bestDist = Infinity
    for (let i = 0; i < nodes.length; i++) {
      const q = nodes[i]!, d = Math.hypot(q.x - p.x, q.z - p.z)
      if (d < bestDist) { bestDist = d; best = i }
    }
    return { id: best, dist: bestDist }
  }

  function route(from: Point, to: Point): readonly Point[] {
    const direct = Math.hypot(to.x - from.x, to.z - from.z)
    if (nodes.length === 0 || direct < 20) return [from, to]
    const start = nearest(from), end = nearest(to)
    if (start.id < 0 || end.id < 0 || start.id === end.id || start.dist + end.dist > direct * 1.1) {
      return [from, to]
    }
    const n = nodes.length
    const dist = new Float64Array(n).fill(Infinity)
    const prev = new Int32Array(n).fill(-1)
    const seen = new Uint8Array(n)
    dist[start.id] = 0

    for (let step = 0; step < n; step++) {
      let u = -1, best = Infinity
      for (let i = 0; i < n; i++) if (!seen[i] && dist[i]! < best) { best = dist[i]!; u = i }
      if (u < 0 || u === end.id) break
      seen[u] = 1
      for (const e of edges[u]!) {
        const alt = best + e.cost
        if (alt < dist[e.to]!) { dist[e.to] = alt; prev[e.to] = u }
      }
    }

    if (!Number.isFinite(dist[end.id]!)) return [from, to]
    const chain: Point[] = []
    for (let cur = end.id; cur !== -1; cur = prev[cur]!) chain.push(nodes[cur]!)
    chain.reverse()
    return [from, ...chain, to]
  }

  return { route, nodeCount: nodes.length }
}
