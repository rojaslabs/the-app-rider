// How plants spread: in stands with open ground between them, never on a grid.
const fraction = (v: number) => v - Math.floor(v)
const lattice = (i: number, j: number, seed: number) => fraction(Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453)
function smoothNoise(x: number, z: number, seed: number) {
  const i = Math.floor(x), j = Math.floor(z), ease = (t: number) => t * t * (3 - 2 * t), u = ease(x - i), v = ease(z - j)
  return (lattice(i, j, seed) * (1 - u) + lattice(i + 1, j, seed) * u) * (1 - v)
    + (lattice(i, j + 1, seed) * (1 - u) + lattice(i + 1, j + 1, seed) * u) * v
}
// 0..1, with patches about `size` metres across and a ragged outline.
export const patches = (x: number, z: number, size: number, seed: number) =>
  .62 * smoothNoise(x / size, z / size, seed) + .27 * smoothNoise(x / size * 2.3 + 9, z / size * 2.3, seed + 1) + .11 * smoothNoise(x / size * 5.1, z / size * 5.1 + 5, seed + 2)

export function generator(seed: number) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

// Remembers who already grows where, so crowns may mingle but trunks keep their distance.
export function thicket() {
  const cell = 8, cells = new Map<string, { x: number, z: number, room: number }[]>()
  return {
    fits(x: number, z: number, room: number) {
      const i = Math.floor(x / cell), j = Math.floor(z / cell)
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++)
        for (const o of cells.get((i + di) + ',' + (j + dj)) ?? []) if (Math.hypot(o.x - x, o.z - z) < o.room + room) return false
      return true
    },
    add(x: number, z: number, room: number) {
      const key = Math.floor(x / cell) + ',' + Math.floor(z / cell)
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key)!.push({ x, z, room })
    },
  }
}
