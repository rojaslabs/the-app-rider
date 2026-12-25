import { minus, unit } from '../shapes/loft'
import { away, blend, chance, gem, plane, plus, sheet, tube, type Facet, type Point, type Tint } from './facets'

// Hair in big facets. Every style starts from the short hair of the base head, whose corners it moves,
// and adds its own pieces: curls, locks, a bun. Hats press down whatever would not fit in them.
export type Hair = 'none' | 'short' | 'quiff' | 'crop' | 'ring' | 'curly' | 'afro' | 'bob' | 'long' | 'bun' | 'ponytail' | 'braid'
export type Beard = 'full' | 'moustache' | 'goatee'
type Style = {
  move(name: string, p: Point): Point
  half: Facet[], whole: Facet[] // on one side, and all around
  ears?: boolean // false when they are covered
  bald?(names: readonly string[]): boolean // planes that show the skin
  brow?: string // when there is no hair to take the colour from
}

const heart: Point = [0, 3, -1], own = /^[a-fh-nm]\d$|^n$/, seed = (name: string) => name.charCodeAt(0) * 7 + Number(name[1] ?? 0) * 3
const swell = (p: Point, k: number) => plus(heart, minus(p, heart), k)
// A layer of hair that hangs around the head, from the front edge on one side to the middle behind.
type Row = readonly [y: number, wide: number, deep: number, from: number] // `from` in degrees from the front
function curtain(rows: readonly Row[], tints: Tint, middle = -.6): Facet[] {
  const n = 6, layer = (by: number) => rows.map(([y, w, d, from]) => Array.from({ length: n }, (_, i): Point => { const a = (from + (180 - from) * i / (n - 1)) * Math.PI / 180; return [i === n - 1 ? 0 : Math.sin(a) * (w - by), y, middle + Math.cos(a) * (d - by)] }))
  const outer = layer(0), inner = layer(.9), last = rows.length - 1, shaded: Tint = [tints[1], tints[1]], core = (p: Point): Point => [0, p[1], middle]
  const quad = (corners: readonly Point[], from: Point, how = tints) => plane(away(corners, from), how)
  return [
    ...sheet(outer, tints, [0, -4, middle]),
    ...inner.slice(1).flatMap((row, r) => row.slice(1).map((p, i) => { const a = inner[r]![i]!; return quad([a, inner[r]![i + 1]!, p, row[i]!], plus(a, minus(a, core(a)), 2), shaded) })),
    ...outer[last]!.slice(1).map((p, i) => quad([outer[last]![i]!, p, inner[last]![i + 1]!, inner[last]![i]!], [p[0], p[1] + 5, p[2]], shaded)),
    ...outer.slice(1).map((row, r) => quad([outer[r]![0]!, row[0]!, inner[r + 1]![0]!, inner[r]![0]!], outer[r]![2]!)),
  ]
}
// Two big locks that part over the forehead and fall to the temples.
const parting = (tints: Tint, low = 1): Facet[] => {
  const from: Point = [0, 10.4, 7.5], near: Point = [2.5, 7.4, 8.4], brow: Point = [5.3, 5, 6], end: Point = [7.3, 5 - 4 * low, 3.1], back: Point = [7.5, 6.4, .8], top: Point = [4.6, 10.6, 4.4]
  return [[from, near, brow], [from, brow, top], [top, brow, back], [brow, end, back], [near, [2.3, 7.6, 7.2], [5, 5.4, 4.6], brow]].map(corners => plane(away(corners as Point[], heart), tints))
}

// How far out a round head of hair goes, by corner or by row.
const round: Readonly<Record<string, number>> = { a: 1.07, b: 1.22, c: 1.32, h1: 1.32, i1: 1.26, n: 1.24, j: 1.34, k: 1.12 }

export function dressHair(style: Hair, tints: Tint, covered: boolean, tight = .92): Style {
  // Under a hat everything over its rim stays inside.
  const press = (name: string, p: Point): Point => covered && own.test(name) && p[1] > 4.8 ? swell(p, tight) : p
  const basic: Style = { move: press, half: [], whole: [] }
  const push = (by: (name: string, p: Point) => number): Style['move'] => (name, p) => own.test(name) && !(covered && p[1] > 4.8) ? swell(p, by(name, p)) : press(name, p)
  if (style === 'none') return { ...basic, move: (name, p) => press(name, own.test(name) ? swell(p, .95) : p), bald: () => true, brow: '#6d4b35' }
  if (style === 'crop') return { ...basic, move: push(() => .965) }
  if (style === 'ring') return {
    ...basic,
    move: (name, p) => press(name, /^[a-fm]/.test(name) ? swell(p, .94) : /^h/.test(name) ? [p[0] * .985, p[1] - 2.4, p[2]] : p),
    bald: names => names.some(o => /^[a-fm]/.test(o)),
  }
  if (style === 'quiff') {
    const raised: Readonly<Record<string, Point>> = { a0: [0, .5, .9], a1: [0, .4, .8], b0: [0, 2.6, 2.6], b1: [.1, 2, 1.7], c0: [0, 2.7, 1.6], d1: [0, .7, .3], d0: [0, .8, .3], b2: [0, .5, .3] }
    return { ...basic, move: (name, p) => covered || !raised[name] ? press(name, p) : plus(p, raised[name]) }
  }
  if (style === 'afro') return { ...basic, move: push(name => (round[name] ?? round[name[0]!] ?? 1.4) + .08 * (chance(seed(name)) - .5)) }
  if (style === 'curly') {
    const curls = ([[0, 8.8, 8.2], [3.2, 8.6, 6.7], [5.8, 7.8, 3.2], [0, 11.6, 5], [3.4, 11, 3.4], [0, 12.4, .4], [3.6, 11.8, -.6], [6.2, 9.4, -.8], [0, 11.6, -4], [3.4, 10, -4.8], [7, 5.6, 1.6], [7.3, 5.8, -2.2], [6.2, 5.6, -5.4], [2.4, 6.6, -7.2], [6.9, 1.7, -3], [5.8, 1.4, -5.6], [2.4, 1.6, -7.4], [5.4, -2.6, -4.2], [2.2, -3, -6.2]] as Point[]).map((p, i) => ({ p, i }))
    const chosen = curls.filter(({ p }) => !covered || p[1] < 4), ball = ({ p, i }: typeof curls[number]) => gem(p, 2.35 + .55 * chance(i + 3), tints, i + 1, .3)
    return { ...basic, half: chosen.filter(({ p }) => p[0] > 0).flatMap(ball), whole: chosen.filter(({ p }) => !p[0]).flatMap(ball) }
  }
  if (style === 'bob') return { ...basic, ears: false, half: [...curtain([covered ? [5.6, 6.7, 7.2, 58] : [7, 7.3, 7.9, 58], [covered ? .6 : 2, 8.2, 8.7, 58], [-3.4, 8.9, 9, 56], [-7.4, 8.6, 8.7, 54], [-9, 7.6, 7.8, 56]], tints), ...covered ? [] : parting(tints)], whole: [] }
  if (style === 'long') return { ...basic, ears: false, half: [...curtain([covered ? [5.6, 6.7, 7.2, 60] : [7, 7.3, 7.9, 60], [covered ? .4 : 1.6, 8.2, 8.7, 60], [-4, 8.6, 9, 62], [-10, 8.7, 9.4, 76], [-16.5, 8.4, 11, 98], [-23, 7.4, 13.4, 118], [-27.5, 4.4, 13.8, 130]], tints), ...covered ? [] : parting(tints, .8)], whole: [] }
  const swept: Style = { ...basic, half: covered ? [] : parting(tints, .45) }
  const tie: Tint = [[.86, .72, .48], [.4, .3, .2]]
  if (style === 'bun') return { ...swept, whole: covered ? gem([0, -1.6, -8.6], [3.6, 3.2, 3], tints, 4, .05) : [...tube([[0, 9.8, -5], [0, 10.9, -5.9], [0, 13.2, -7.6], [0, 14.9, -8.8]], [2.4, 3.9, 3.7, 1.7], tints, 7), ...tube([[0, 9.2, -4.6], [0, 10.4, -5.5]], [2.9, 2.9], tie, 8)] }
  if (style === 'ponytail') {
    const from: Point = covered ? [0, .4, -7] : [0, 7.4, -6.6], path: Point[] = covered ? [from, [0, 0, -9.4], [0, -4.6, -11.2], [0, -10.4, -11.4], [0, -15.6, -11.8]] : [from, [0, 8.6, -9.4], [0, 6.2, -13], [0, -.6, -14.2], [0, -7.6, -12.6], [0, -13.2, -12.2]]
    return { ...swept, whole: [...tube(path, ([1.3, 1.9, [2.9, 2.4], [3, 2.3], [2.2, 1.7], 0] as const).slice(covered ? 1 : 0), tints), ...tube([blend(path[0]!, path[1]!, .45), blend(path[0]!, path[1]!, .85)], [2.1, 2.1], tie)] }
  }
  if (style === 'braid') {
    const path: Point[] = [[0, -3.4, -7], [0, -6.6, -9], [0, -10, -10.4], [0, -13.6, -11.4], [0, -17.2, -12.4], [0, -20.8, -13.4], [0, -24.2, -14]], last = path.at(-1)!
    return { ...swept, whole: [...path.flatMap((p, i) => { const s = 2.5 - .17 * i; return gem([(i % 2 - .5) * .7, p[1], p[2]], [s, 2.35, s * .85], tints, i + 2, .16) }), ...tube([plus(last, [0, -1.6, 0]), plus(last, [0, -2.8, -.1])], [1.35, 1.35], tie), ...tube([plus(last, [0, -2.6, -.1]), plus(last, [0, -4.6, -.2]), plus(last, [0, -7.4, 0])], [1, 1.5, 0], tints)] }
  }
  return basic
}

// `planes` of the skin by the names of their corners, and where each corner is.
export function growBeard(kind: Beard, tints: Tint, planes: readonly (readonly string[])[], spots: ReadonlyMap<string, Point>): Facet[] {
  const lip = (size: number) => tube([[-.02, -5.6, 9.4], [1.7, -5.85, 9], [3.2, -6.75, 7.6], [4.1 * size, -7.4 - .5 * size, 6.3]], [[.7 * size, .55], [.78 * size, .6], [.55 * size, .45], 0], tints)
  if (kind === 'moustache') return lip(1.15)
  // The jaw again, some millimetres out. Where it ends it goes back to the skin.
  const full = kind === 'full', grown = full ? /^(K|C|D|V|J|Q)\d?$/ : /^(K|C|D)\d$/, rim = full ? /^(O\d|M|E3|S5|S6)$/ : /^(O\d|Q|J1|V\d|M)$/, core: Point = [0, -5.4, 1]
  const out = (name: string): Point => {
    const p = spots.get(name)!, way = unit(minus(p, core))
    if (!grown.test(name)) return plus(p, way, .05)
    const thick = full ? name === 'Q' ? .45 : 1 + .25 * chance(seed(name)) : .7
    return plus(plus(p, way, thick), [0, /^[CDV]/.test(name) ? -.9 * thick : 0, 0])
  }
  const shell = planes.filter(names => names.every(o => grown.test(o) || rim.test(o)) && names.some(o => grown.test(o))).map(names => plane(names.map(out), tints))
  return [...shell, ...lip(full ? 1 : .7)]
}
