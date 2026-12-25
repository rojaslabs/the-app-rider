import { expect, it } from 'vitest'
import { cross, minus, type Point } from '../shapes/loft'
import { carveHead, sides, type Facet } from './facets'

const facets = carveHead({ skin: '#ffbf88', hair: '#74513a' }), half = facets.length / 2
const plane = ([corners]: Facet) => cross(minus(corners[1]!, corners[0]!), minus(corners[2]!, corners[0]!))
const of = (...tags: string[]) => facets.slice(0, sides.length).filter((_, i) => tags.includes(sides[i]!.tag))

it('joins its planes edge to edge, all of them turned outwards', () => {
  for (const tags of [['skin', 'mouth', 'hair', 'under'], ['neck'], ['ear', 'hollow'], ['brow']]) {
    const walked = new Map<string, number>()
    for (const { names } of sides.filter(o => tags.includes(o.tag))) names.forEach((a, i) => { const edge = `${a} ${names[(i + 1) % names.length]!}`; walked.set(edge, (walked.get(edge) ?? 0) + 1) })
    // The same edge walked twice the same way would mean two planes that look to opposite sides.
    expect([...walked].filter(([, n]) => n > 1), tags.join()).toEqual([])
  }
  // The face looks forwards, the back of the hair backwards and the top up.
  for (const f of of('skin')) if (f[0].every(p => p[2] > 5 && p[1] > -1 && p[1] < 7)) expect(plane(f)[2]).toBeGreaterThan(0)
  for (const f of of('hair')) if (f[0].every(p => p[2] < -4)) expect(plane(f)[2]).toBeLessThan(0)
  for (const f of of('hair')) if (f[0].every(p => p[1] > 8.5)) expect(plane(f)[1]).toBeGreaterThan(0)
})

it('joins the jaw to the ear, and leaves no gap between the hair, the ear and the neck', () => {
  const used = new Map<string, number>()
  for (const { names, tag } of sides) if (!['neck', 'brow'].includes(tag)) names.forEach((a, i) => { const edge = [a, names[(i + 1) % names.length]!].sort().join(' '); used.set(edge, (used.get(edge) ?? 0) + 1) })
  const side = (name: string) => sides.some(({ names, tag }) => names.includes(name) && tag === 'skin')
  expect(['J2', 'S6', 'S5', 'S4', 'k2'].every(side)).toBe(true)
  for (const edge of ['J2 S6', 'S5 S6', 'S4 S5', 'S3 S4', 'S6 k2', 'S4 n', 'i2 n', 'i2 j2', 'j2 k2']) expect(used.get(edge), edge).toBe(2)
})

it('is the same on both sides, with a colour and a light for every corner', () => {
  const key = ([corners]: Facet, way: number) => corners.map(([x, y, z]) => [x * way + 0, y, z].map(v => v.toFixed(3)).join()).sort().join('|')
  const other = new Set(facets.slice(half).map(f => key(f, 1).replaceAll('-0.000', '0.000')))
  expect(facets.slice(0, half).every(f => other.has(key(f, -1).replaceAll('-0.000', '0.000')))).toBe(true)
  for (const f of facets) {
    const [corners, color, normals] = f, n = plane(f), l = Math.hypot(...n)
    expect(corners.flat().every(Number.isFinite)).toBe(true)
    if (typeof color === 'string') expect(color).toMatch(/^#[0-9a-f]{6}$/)
    else expect(color.flat().every(v => v >= 0 && v <= 1.001)).toBe(true)
    for (const m of normals ?? []) { expect(Math.hypot(...m)).toBeCloseTo(1, 3); expect((m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) / l).toBeGreaterThan(.6) }
  }
  expect(facets.length).toBeLessThan(450)
})

it('wears short hair and shows both eyes', () => {
  const hair: Point[] = of('hair', 'under').flatMap(([corners]) => [...corners])
  expect(hair.filter(([x, y, z]) => z > 4 && Math.abs(x) < 5 && y < 6)).toHaveLength(0)
  expect(Math.min(...hair.map(p => p[1]))).toBeGreaterThan(-7.5)
  // Every plane of the skin that crosses the button of an eye lies behind it.
  const eye = facets.slice(sides.length, half)[0]![0], centre = eye.reduce((sum, p) => [sum[0] + p[0] / eye.length, sum[1] + p[1] / eye.length, sum[2] + p[2] / eye.length] as Point, [0, 0, 0] as Point)
  for (const f of of('skin')) if (sides[facets.indexOf(f)]!.names.includes('R2') && sides[facets.indexOf(f)]!.names.includes('E2')) for (const p of eye) {
    const n = plane(f), l = Math.hypot(...n), away = minus(p, f[0][0]!)
    if (Math.sign(p[1]) === Math.sign(f[0].reduce((sum, q) => sum + q[1], 0))) expect((away[0] * n[0] + away[1] * n[1] + away[2] * n[2]) / l).toBeGreaterThan(-.02)
  }
  expect(centre[2]).toBeGreaterThan(6.4)
})
