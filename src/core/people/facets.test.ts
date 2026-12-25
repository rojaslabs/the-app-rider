import { expect, it } from 'vitest'
import { cross, minus, type Point } from '../shapes/loft'
import { carveFace, carveHair, triangles, type Facet } from './facets'

const faces = carveFace({ skin: '#eeb48d', hair: '#744637', eyes: '#2f8f92' }), skin = faces.slice(0, triangles.length * 2 * 16)
const plane = ([corners]: Facet) => cross(minus(corners[1]!, corners[0]!), minus(corners[2]!, corners[0]!))

it('closes the skin of the head, except for the eyes and the neck', () => {
  const edges = new Map<string, number>()
  for (const { names } of triangles) names.forEach((a, k) => { const key = [a, names[(k + 1) % 3]!].sort().join(); edges.set(key, (edges.get(key) ?? 0) + 1) })
  expect(Math.max(...edges.values())).toBe(2)
  const middle = (name: string) => name.startsWith('F') || name.endsWith('o')
  const open = [...edges].filter(([, n]) => n === 1).map(([key]) => key.split(',') as [string, string]).filter(([a, b]) => !(middle(a) && middle(b)) && !(a.startsWith('E') && b.startsWith('E')))
  expect(open.map(edge => edge.join('-')).sort()).toEqual(['Fm-Ua', 'Rc-Ro', 'Rc-Ub', 'Ua-Ub'])
})

it('looks the same on both sides, with a colour and a light for every corner', () => {
  const key = ([corners]: Facet, side: number) => corners.map(([x, y, z]) => [x * side, y, z].map(v => (Math.round(v * 200) + 0).toString()).join()).sort().join('|')
  const all = new Set(skin.map(f => key(f, 1)))
  expect(skin.filter(f => !all.has(key(f, -1))).length).toBeLessThan(skin.length * .02)
  for (const f of faces) {
    const [corners, color, normals] = f
    expect(corners.flat().every(Number.isFinite)).toBe(true)
    if (typeof color === 'string') expect(color).toMatch(/^#[0-9a-f]{6}$/)
    else expect(color.flat().every(v => v >= 0 && v <= 1.001)).toBe(true)
    for (const n of normals ?? []) expect(Math.hypot(...n)).toBeCloseTo(1, 3)
  }
  expect(faces.length).toBeLessThan(5200)
})

it('turns every face outwards, and its light with it', () => {
  // Seen from in front, the forehead, the cheeks and the chin show their outer side.
  const front = skin.filter(([corners]) => corners.every(p => p[2] > 7 && p[1] > -2.5 && p[1] < 5))
  expect(front.length).toBeGreaterThan(200)
  expect(front.every(f => plane(f)[2] > 0)).toBe(true)
  for (const f of skin) {
    const n = plane(f), l = Math.hypot(...n)
    if (l > 1e-4) for (const m of f[2]!) expect((m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) / l).toBeGreaterThan(0)
  }
})

it('cuts the hair short: over the eyes, above the collar', () => {
  const corners: Point[] = carveHair('#744637').flatMap(([list]) => [...list])
  expect(corners.every(([x, y, z]) => Number.isFinite(x + y + z))).toBe(true)
  // Nothing over the eyes, and nothing under the nape.
  expect(corners.filter(([x, y, z]) => z > 6 && Math.abs(x) < 5 && y < 3)).toHaveLength(0)
  expect(Math.min(...corners.map(p => p[1]))).toBeGreaterThan(-7.5)
})
