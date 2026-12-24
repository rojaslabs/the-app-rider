import { generator } from './growth'

// A hedge maze seven paths wide: every spot can be reached, and a few extra openings make loops.
const n = 7, cell = 4.6, luck = generator(83)
export const maze = { x: 100, z: 908, half: n * cell / 2, cell, n, entrance: 1 }
const open = new Set<string>(), seen = new Set<string>(['3,3']), path: [number, number][] = [[3, 3]]
const between = (i: number, j: number, a: number, b: number) => [i, j, a, b].join() < [a, b, i, j].join() ? [i, j, a, b].join() : [a, b, i, j].join()
while (path.length) {
  const [i, j] = path[path.length - 1]!
  const ways = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([a, b]) => [i + a, j + b] as [number, number])
    .filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen.has(`${a},${b}`))
  // The way into the middle is found from the outside, so it only opens on one side.
  if (!ways.length || (i === 3 && j === 3 && path.length === 1 && seen.size > 1)) { path.pop(); continue }
  const [a, b] = ways[Math.floor(luck() * ways.length)]!
  open.add(between(i, j, a, b))
  seen.add(`${a},${b}`)
  path.push([a, b])
}
for (const [i, j, a, b] of [[0, 4, 1, 4], [5, 1, 5, 2], [2, 6, 3, 6]] as const) open.add(between(i, j, a, b))
export const passable = (i: number, j: number, a: number, b: number) => open.has(between(i, j, a, b))

// Centre of a path square, and every stretch of hedge with its half extents.
export const square = (i: number, j: number) => ({ x: maze.x + (i - (n - 1) / 2) * cell, z: maze.z + (j - (n - 1) / 2) * cell })
export const hedges: { x: number, z: number, w: number, d: number }[] = []
for (let i = 0; i <= n; i++) for (let k = 0; k < n; k++) {
  const line = -maze.half + i * cell, middle = square(k, k)
  if (i === 0 ? k !== maze.entrance : i === n || !passable(i - 1, k, i, k)) hedges.push({ x: maze.x + line, z: middle.z, w: 0, d: cell / 2 })
  if (i === 0 || i === n || !passable(k, i - 1, k, i)) hedges.push({ x: middle.x, z: maze.z + line, w: cell / 2, d: 0 })
}
