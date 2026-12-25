import { expect, it } from 'vitest'
import { cross, minus, type Point } from '../shapes/loft'
import type { Facet } from './facets'
import type { Beard, Hair } from './hair'
import { carveHead, carveNeck, sides, type Cut } from './head'
import type { Hat } from './wear'

const base: Cut = { skin: '#ffbf88', hair: ['short', '#74513a'] }, facets = carveHead(base), half = facets.length / 2
const plane = ([corners]: Facet) => cross(minus(corners[1]!, corners[0]!), minus(corners[2]!, corners[0]!))
const of = (...tags: string[]) => facets.slice(0, sides.length).filter((_, i) => tags.includes(sides[i]!.tag))
const key = ([corners]: Facet, way: number) => corners.map(([x, y, z]) => [x * way + 0, y, z].map(v => v.toFixed(3)).join()).sort().join('|').replaceAll('-0.000', '0.000')
// Every plane has a colour and a light for each corner, and none is lit from the wrong side.
function sound(list: readonly Facet[], where: string) {
  const wrong = list.filter(f => {
    const [corners, color, normals = []] = f, n = plane(f), l = Math.hypot(...n)
    if (!corners.flat().every(Number.isFinite)) return true
    if (typeof color === 'string' ? !/^#[0-9a-f]{6}$/.test(color) : color.length !== corners.length || !color.flat().every(v => v >= 0 && v <= 1.001)) return true
    return normals.some(m => Math.abs(Math.hypot(...m) - 1) > .001 || l > .02 && m[0] * n[0] + m[1] * n[1] + m[2] * n[2] <= 0)
  })
  expect(wrong, where).toHaveLength(0)
}
const size = (list: readonly Facet[]) => [0, 1, 2].map(axis => { const all = list.flatMap(([corners]) => corners.map(p => p[axis]!)); return [Math.min(...all), Math.max(...all)] as const })

// The corners of everything green.
const green = (list: readonly Facet[]) => list.filter(([, color]) => typeof color !== 'string' && color.every(([r, g, b]) => g > r + .02 && g > b + .02)).flatMap(([corners]) => corners)

it('joins its planes edge to edge, all of them turned outwards', () => {
  for (const tags of [['skin', 'mouth', 'hair', 'under'], ['ear', 'hollow'], ['brow']]) {
    const walked = new Map<string, number>()
    for (const { names } of sides.filter(o => tags.includes(o.tag))) names.forEach((a, i) => { const edge = `${a} ${names[(i + 1) % names.length]!}`; walked.set(edge, (walked.get(edge) ?? 0) + 1) })
    // The same edge walked twice the same way would mean two planes that look to opposite sides.
    expect([...walked].filter(([, n]) => n > 1), tags.join()).toEqual([])
  }
  // The face looks forwards, the back of the hair backwards and the top up.
  for (const f of of('skin')) if (f[0].every(p => p[2] > 5 && p[1] > -1 && p[1] < 7)) expect(plane(f)[2]).toBeGreaterThan(0)
  for (const f of of('hair')) if (f[0].every(p => p[2] < -4)) expect(plane(f)[2]).toBeLessThan(0)
  for (const f of of('hair')) if (f[0].every(p => p[1] > 8.5)) expect(plane(f)[1]).toBeGreaterThan(0)
  for (const [corners] of carveNeck(base.skin)) { const n = plane([corners, '#000000']), x = corners.reduce((sum, p) => sum + p[0], 0), z = corners.reduce((sum, p) => sum + p[2] + 1, 0); expect(n[0] * x + n[2] * z).toBeGreaterThan(0) }
})

it('joins the jaw to the ear, and leaves no gap between the hair, the ear and the neck', () => {
  const used = new Map<string, number>()
  for (const { names, tag } of sides) if (tag !== 'brow') names.forEach((a, i) => { const edge = [a, names[(i + 1) % names.length]!].sort().join(' '); used.set(edge, (used.get(edge) ?? 0) + 1) })
  const side = (name: string) => sides.some(({ names, tag }) => names.includes(name) && tag === 'skin')
  expect(['J2', 'S6', 'S5', 'S4', 'k2'].every(side)).toBe(true)
  for (const edge of ['J2 S6', 'S5 S6', 'S4 S5', 'S3 S4', 'S6 k2', 'S4 n', 'i2 n', 'i2 j2', 'j2 k2']) expect(used.get(edge), edge).toBe(2)
})

it('is the same on both sides, with a colour and a light for every corner', () => {
  const other = new Set(facets.slice(half).map(f => key(f, 1)))
  expect(facets.slice(0, half).every(f => other.has(key(f, -1)))).toBe(true)
  sound(facets, 'base')
  sound(carveNeck(base.skin), 'neck')
  expect(facets.length).toBeLessThan(450)
})

it('wears short hair and shows both eyes', () => {
  const hair: Point[] = of('hair', 'under').flatMap(([corners]) => [...corners])
  expect(hair.filter(([x, y, z]) => z > 4 && Math.abs(x) < 5 && y < 6)).toHaveLength(0)
  expect(Math.min(...hair.map(p => p[1]))).toBeGreaterThan(-7.5)
  // Every plane of the skin that crosses the button of an eye lies behind it.
  const eye = facets.slice(sides.length, half)[0]![0]
  for (const [i, f] of facets.slice(0, sides.length).entries()) if (sides[i]!.tag === 'skin' && sides[i]!.names.includes('R2') && sides[i]!.names.includes('E2')) for (const p of eye) {
    const n = plane(f), l = Math.hypot(...n), away = minus(p, f[0][0]!)
    if (Math.sign(p[1]) === Math.sign(f[0].reduce((sum, q) => sum + q[1], 0))) expect((away[0] * n[0] + away[1] * n[1] + away[2] * n[2]) / l).toBeGreaterThan(-.02)
  }
  expect(eye.reduce((sum, p) => sum + p[2], 0) / eye.length).toBeGreaterThan(6.4)
})

const styles: readonly Hair[] = ['none', 'short', 'quiff', 'crop', 'ring', 'curly', 'afro', 'bob', 'long', 'bun', 'ponytail', 'braid'], hats: readonly Hat[] = ['beret', 'straw', 'beanie', 'cap', 'kerchief', 'bowler', 'baker'], beards: readonly Beard[] = ['full', 'moustache', 'goatee']

it('keeps the size of the base head with any hair, hat, beard and face', () => {
  const [width, height, depth] = size(facets) as [readonly [number, number], readonly [number, number], readonly [number, number]]
  for (const style of styles) for (const hat of [undefined, ...hats]) {
    const list = carveHead({ skin: '#ffffff', hair: [style, '#00ff00'], ...hat ? { hat: [hat, '#00ff00'] as const, band: '#00ff00' } : {} }), [w, h, d] = size(list) as typeof width[]
    sound(list, `${style} ${hat ?? ''}`)
    expect(w![1] - w![0], style).toBeLessThan(hat === 'straw' ? 35 : 25)
    expect(h![1], `${style} ${hat ?? ''}`).toBeLessThan(height[1] + 9.5)
    // Nothing comes down over the eyes.
    expect(green(list).filter(p => p[2] > 5.5 && Math.abs(p[0]) < 4.6 && p[1] < 1.6 && p[1] > -3), `${style} ${hat ?? ''}`).toHaveLength(0)
    expect(d![1], style).toBeGreaterThanOrEqual(depth[1] - .01)
    expect(list.length).toBeLessThan(1700)
  }
  for (const kind of beards) {
    const list = carveHead({ ...base, beard: [kind, '#3a2a22'] }), [, h] = size(list)
    sound(list, kind)
    expect(h![0], kind).toBeGreaterThan(height[0] - 2.2)
  }
  const odd = carveHead({ ...base, glasses: '#241a16', face: { wide: 1.1, jaw: 1.12, chin: 1.2, nose: 1.35, cheeks: 1.3, brows: 1.5, tilt: .6, smile: 2, lips: '#c25f52', age: 1.1, blush: 1.9, freckles: true, stubble: .8 } }), [w, h] = size(odd)
  sound(odd, 'odd')
  expect(w![1]).toBeLessThan(width[1] * 1.2)
  expect(h![0]).toBeGreaterThan(height[0] - 1.2)
})

it('hides under a hat all the hair that would come through it', () => {
  for (const style of styles) for (const hat of hats) {
    const bare = carveHead({ skin: '#ffffff', hair: ['none', '#ffffff'], hat: [hat, '#ff0000'] }), worn = carveHead({ skin: '#ffffff', hair: [style, '#00ff00'], hat: [hat, '#ff0000'] })
    const crown = Math.max(...bare.flatMap(([corners]) => corners.map(p => p[1])))
    const hair = green(worn)
    if (hair.length) expect(Math.max(...hair.map(p => p[1])), `${style} ${hat}`).toBeLessThan(crown - 1)
  }
})
