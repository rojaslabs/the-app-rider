import { Color } from 'three'
import { cross, minus, unit, type Facet, type Loft, type Point } from '../shapes/loft'
import { shade } from './cloth'

export type { Facet }

// Heads as in an illustrated game: soft skin where the planes barely show, calm eyes, brows like blocks
// and hair cut in a few big facets. Everything here is in centimetres from between the eyes: x to the
// person's left, y up and z forwards.
export type Cut = {
  skin: string, hair: string, eyes: string
  lips?: string
  jaw?: number, chin?: number, nose?: number, brows?: number // 1 on average
  smile?: number // how far the corners of the mouth go up, in centimetres
  blush?: number, shaved?: number // how much a shaved beard darkens the jaw, 0..1
}

const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const plus = (a: Point, b: Point, k = 1): Point => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
function mean(list: readonly Point[]): Point {
  let x = 0, y = 0, z = 0
  for (const p of list) { x += p[0]; y += p[1]; z += p[2] }
  return [x / list.length, y / list.length, z / list.length]
}
const flip = ([x, y, z]: Point): Point => [-x, y, z]
const chance = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
const bell = (x: number) => Math.exp(-x * x)
// Counterclockwise when seen from outside, which is away from `centre`.
export function outwards(corners: readonly Point[], centre: Point): readonly Point[] {
  return dot(cross(minus(corners[1]!, corners[0]!), minus(corners[2]!, corners[0]!)), minus(mean(corners), centre)) < 0 ? [...corners].reverse() : corners
}
const mirrored = (list: readonly Facet[]): Facet[] => [...list, ...list.map(([corners, color, normals]): Facet => {
  const other = corners.map(flip).reverse(), paints = typeof color === 'string' ? color : [...color].reverse()
  return normals ? [other, paints, normals.map(flip).reverse()] : [other, paints]
})]

// Half a face, by names: F down the middle, G beside it, E around the eye, N nose, L lips, B brow, C and
// D cheek, K chin, J jaw up to the ear, S side, and what lies under the hair.
const face: Readonly<Record<string, Point>> = {
  Fa: [0, 8.2, 6.4], Fb: [0, 5.2, 8.4], Fc: [0, 2.4, 8.7], Fd: [0, .1, 8.5], Fe: [0, -3.6, 10.9], Ff: [0, -4.7, 9], Fg: [0, -6.12, 9.22], Fh: [0, -6.5, 9.1], Fi: [0, -7.35, 9.1], Fj: [0, -8.1, 8.45], Fk: [0, -9.5, 9.1], Fl: [0, -10.6, 8.2], Fm: [0, -10, 4],
  Ga: [3.1, 7.6, 6.1], Gb: [2.3, 4.9, 8], Gc: [1.3, 2.5, 8.55], Gd: [.95, 0, 8.05],
  Ea: [1.7, -.35, 7.55], Eb: [2.35, .5, 8.05], Ec: [3.4, .84, 8.12], Ed: [4.5, .58, 7.55], Ee: [5.15, -.15, 6.75], Ef: [4.45, -.95, 7.15], Eg: [3.35, -1.2, 7.65], Eh: [2.35, -1, 7.7],
  Na: [.95, -2, 8.9], Nb: [1.5, -3.75, 9], Nc: [1.85, -4.25, 8.2], Nd: [.75, -4.4, 9.7],
  La: [.7, -6, 9.25], Lb: [2.6, -6.45, 8.15], Lc: [1.3, -7.2, 8.95], Ld: [1.1, -6.5, 8.95],
  Ba: [3.5, 3, 8.35], Bb: [5.1, 2.6, 7.35], Bc: [6.1, 1.2, 5.8], Ca: [2.6, -2.6, 7.9], Cb: [4.2, -3, 7.7], Cc: [5.6, -2, 6.4], Cd: [6.4, -.5, 4.6], Da: [3.1, -4.8, 7.9], Db: [4.6, -5.4, 6.6], Dc: [6.1, -4.5, 4],
  Ka: [1.9, -9.6, 8.4], Kb: [1.6, -10.5, 7.5], Kc: [2.2, -8.2, 8.1], Ja: [3.4, -9.35, 6.9], Jb: [4.9, -8.6, 4.3], Jc: [6.05, -7, .9], Jd: [4.2, -4.7, -.9], Ua: [2.7, -9.2, 3.4], Ub: [3, -6.6, -.2],
  Sa: [6.7, 2.2, 3.5], Sb: [6.9, -.8, 1.6], Sc: [6.75, -3.9, .9], Ta: [5.4, 6.3, 4.8], Tb: [6.1, 4.1, 4.9],
  Ra: [6.7, 3, -1.5], Rb: [5.7, -1, -3.2], Rc: [3.2, -4.6, -4.2], Ro: [0, -5, -5.2], Xa: [4.4, 9.8, .5], Xo: [0, 11, 1], Yo: [0, 9.2, -7], Ya: [4.6, 7, -6.2], Zo: [0, 2.5, -9.2], Za: [5.1, 1.5, -7],
}
const skins = {
  plain: `Fa Ga Gb,Fa Gb Fb,Ga Ta Gb,Gb Ta Ba,Ta Tb Ba,Ba Tb Bb,Tb Bc Bb,Fb Gb Gc,Fb Gc Fc,Gb Ba Gc,Fc Gc Gd,Fc Gd Fd,Gc Ea Gd,Bc Cd Ee,Ee Cd Cc,Gd Eh Na,Fd Gd Na,Fd Na Fe,Fe Na Nb,Fe Nb Nd,Na Ca Nc,Na Nc Nb,Eh Ca Na,
    Ff Nc La,Ff La Fg,Nc Ca Da,Nc Da Lb,Nc Lb La,Cd Sb Sc,Cd Sc Dc,Cd Sa Sb,Bc Sa Cd,Tb Sa Bc,Ta Sa Tb,Sc Rb Jd,Sc Jd Jc,Jd Rb Rc,Jd Rc Ub,Jc Jd Ub,Sa Ra Sb,Sb Ra Rb,Sb Rb Sc,Gc Ba Eb,Gc Eb Ea,Ba Ec Eb,Ba Bb Ec,Bb Ed Ec,Bb Bc Ed,Bc Ee Ed,Gd Ea Eh,Fe Nd Ff,Nd Nb Nc,
    Ee Cc Ef,Ef Cc Cb,Ef Cb Eg,Eg Cb Ca,Eg Ca Eh,Ca Cb Da,Cb Db Da,Cb Cc Db,Cc Dc Db,Cc Cd Dc,Dc Sc Jc,Dc Jc Jb,Dc Jb Db,Db Jb Ja,Da Db Ja,Da Ja Kc,Da Kc Lb,Lb Kc Lc,Fi Lc Kc,Fi Kc Fj,Fj Kc Ka,Fj Ka Fk,Kc Ja Ka,Fk Ka Kb,Fk Kb Fl,Ka Ja Kb,
    Fl Kb Fm,Kb Ua Fm,Kb Ja Ua,Ja Jb Ua,Jb Ub Ua,Jb Jc Ub`,
  nostril: 'Nd Nc Ff', upperLip: 'Fg La Ld,Fg Ld Fh,La Lb Ld', lowerLip: 'Fh Ld Lc,Fh Lc Fi,Ld Lb Lc',
  scalp: 'Fa Xo Xa,Fa Xa Ga,Ga Xa Ta,Ta Xa Sa,Sa Xa Ra,Xa Ya Ra,Xo Yo Ya,Xo Ya Xa,Yo Zo Za,Yo Za Ya,Ya Za Ra,Ra Za Rb,Za Rc Rb,Za Zo Ro,Za Ro Rc',
}
type Region = keyof typeof skins
export const triangles = (Object.entries(skins) as [Region, string][]).flatMap(([region, list]) => list.split(',').map(names => ({ region, names: names.trim().split(' ') as [string, string, string] })))

type Face = { v: readonly [number, number, number], tag: string, plane: Point }
type Shell = { points: Point[], faces: Face[] }
// An edge, whichever way it is walked.
const edge = (a: number, b: number) => a < b ? a * 65536 + b : b * 65536 + a
const normal = (points: readonly Point[], [a, b, c]: Face['v']) => cross(minus(points[b]!, points[a]!), minus(points[c]!, points[a]!))
const pairs = ([a, b, c]: Face['v']) => [[a, b], [b, c], [c, a]] as const
// A mesh from named corners, all of its triangles turned the same way: out of the one closest to the front.
function shell(at: Readonly<Record<string, Point>>, list: readonly { names: readonly string[], tag: string }[]): Shell {
  const names = [...new Set(list.flatMap(o => o.names))], points = names.map(n => at[n]!), raw = list.map(o => o.names.map(n => names.indexOf(n)) as unknown as Face['v']), edges = new Map<number, number[]>()
  raw.forEach((v, i) => { for (const [a, b] of pairs(v)) edges.set(edge(a, b), [...edges.get(edge(a, b)) ?? [], i]) })
  const front = raw.map((v, i) => [Math.abs(unit(normal(points, v))[2]) * mean(v.map(n => points[n]!))[2], i] as const).sort((a, b) => b[0] - a[0])[0]![1], done = new Map<number, Face['v']>(), queue = [front], turn = ([a, b, c]: Face['v']) => [c, b, a] as const
  done.set(front, normal(points, raw[front]!)[2] > 0 ? raw[front]! : turn(raw[front]!))
  for (const i of queue) for (const [a, b] of pairs(done.get(i)!)) for (const j of edges.get(edge(a, b))!) if (!done.has(j)) {
    done.set(j, pairs(raw[j]!).some(([c, d]) => c === a && d === b) ? turn(raw[j]!) : raw[j]!)
    queue.push(j)
  }
  return { points, faces: raw.map((_, i) => ({ v: done.get(i)!, tag: list[i]!.tag, plane: [0, 0, 0] })) }
}
// Every triangle in four, with the corners rounded off (Loop's scheme).
function split({ points, faces }: Shell): Shell {
  const edges = new Map<number, { ends: readonly [number, number], across: number[] }>(), around = points.map(() => new Set<number>()), rim = points.map((): number[] => [])
  for (const { v } of faces) pairs(v).forEach(([a, b], i) => { const k = edge(a, b), e = edges.get(k); if (e) e.across.push(v[(i + 2) % 3]!); else edges.set(k, { ends: [a, b], across: [v[(i + 2) % 3]!] }); around[a]!.add(b); around[b]!.add(a) })
  for (const { ends: [a, b], across } of edges.values()) if (across.length === 1) { rim[a]!.push(b); rim[b]!.push(a) }
  const next = points.map((p, i): Point => {
    if (rim[i]!.length) return plus([p[0] * .75, p[1] * .75, p[2] * .75], mean(rim[i]!.map(n => points[n]!)), .25)
    const n = around[i]!.size, k = n > 3 ? 3 / 8 : 9 / 16
    return plus([p[0] * (1 - k), p[1] * (1 - k), p[2] * (1 - k)], mean([...around[i]!].map(n => points[n]!)), k)
  }), middles = new Map<number, number>()
  for (const [name, { ends: [a, b], across }] of edges) {
    const half = mean([points[a]!, points[b]!])
    middles.set(name, next.push(across.length === 1 ? half : plus([half[0] * .75, half[1] * .75, half[2] * .75], mean(across.map(n => points[n]!)), .25)) - 1)
  }
  return { points: next, faces: faces.flatMap(({ v: [a, b, c], ...rest }) => { const x = middles.get(edge(a, b))!, y = middles.get(edge(b, c))!, z = middles.get(edge(c, a))!; return ([[a, x, z], [x, b, y], [z, y, c], [x, y, z]] as const).map(v => ({ v, ...rest })) }) }
}
// Softened, but still going through its corners and remembering the planes it was drawn with.
function soften(rough: Shell, times: number): Shell {
  const loose = split(rough), points = rough.points.map((p, i) => plus(p, minus(p, loose.points[i]!), .85))
  let mesh: Shell = { points, faces: rough.faces.map(f => ({ ...f, plane: unit(normal(rough.points, f.v)) })) }
  for (let i = 0; i < times; i++) mesh = split(mesh)
  return mesh
}
const rgb = (color: string): Point => { const { r, g, b } = new Color(color); return [r, g, b] }
const blend = (a: Point, b: Point, t: number) => plus(a, minus(b, a), t)
// Corners with the colour of their place, and light that shows the planes by as much as `flat`.
function paint({ points, faces }: Shell, flat: number, color: (p: Point, tag: string) => Point): Facet[] {
  const round = points.map((): Point => [0, 0, 0])
  for (const { v } of faces) { const n = normal(points, v); for (const i of v) round[i] = plus(round[i]!, n) }
  return faces.map(({ v, tag, plane }): Facet => [v.map(i => points[i]!), v.map(i => color(points[i]!, tag)), v.map(i => unit(blend(unit(round[i]!), plane, flat)))])
}

function shape({ jaw = 1, chin = 1, nose = 1, smile = 0 }: Cut) {
  return Object.fromEntries(Object.entries(face).map(([name, [x, y, z]]): [string, Point] => {
    if (/^(J|D[bc]|U)/.test(name)) x *= 1 + (jaw - 1) * (name.startsWith('J') ? 1 : .5)
    if (/^(K|Fk|Fl)/.test(name)) { x *= 1 + (chin - 1) * 1.6; y -= (chin - 1) * 1.5; z += (chin - 1) * 1.5 }
    if (name === 'Fe' || name === 'Nd') z += (nose - 1) * 3
    if (/^N[bcd]/.test(name)) x *= 1 + (nose - 1) * .8
    if (name === 'Lb') { x += smile * .3; y += smile; z -= smile * .2 }
    return [name, [x, y, z]]
  }))
}

// A block: an outline in relief, with its front edges cut at an angle.
function block(front: readonly Point[], deep: Point, bevel: number, color: string): Facet[] {
  const middle = mean(front), top = front.map(p => { const to = minus(middle, p), l = Math.hypot(...to) || 1; return plus(p, to, Math.min(.45, bevel / l)) }), base = front.map(p => plus(p, deep)), centre = plus(middle, deep, 1.4)
  return [...front.slice(2).map((_, i): Facet => [outwards([top[0]!, top[i + 1]!, top[i + 2]!], centre), color]), ...front.map((_, i): Facet => { const q = (i + 1) % front.length; return [outwards([top[i]!, top[q]!, base[q]!, base[i]!], centre), shade(color, .9 + .16 * chance(i + 4))] })]
}

export function carveFace(cut: Cut): Facet[] {
  const { skin, hair, eyes, lips = shade(skin, .97, '#d8625c', .34), blush = 1, brows = 1, shaved = 0 } = cut, half = shape(cut), list: Facet[] = []
  const both = { ...half, ...Object.fromEntries(Object.entries(half).filter(([, p]) => p[0] > 0).map(([name, p]) => [`-${name}`, flip(p)])) }, other = (name: string) => half[name]![0] > 0 ? `-${name}` : name
  const head = soften(shell(both, triangles.flatMap(({ region: tag, names }) => [{ names, tag }, { names: names.map(other), tag }])), 2)
  // Blood close to the skin on the nose and the cheeks, shade in the sockets and under the chin.
  const base = rgb(skin), warm = rgb(shade(skin, 1, '#f0564a', .5)), deep = rgb(shade(skin, .55, '#7a2c34', .3)), beard = rgb(shade(skin, .86, '#5c6470', .3)), under = rgb(shade(skin, .74, '#8a3a34', .12))
  const flesh = ([x, y, z]: Point): Point => {
    const a = Math.abs(x)
    let c = blend(base, warm, blush * Math.min(.8, .62 * bell(Math.hypot(x, y + 3.6, z - 10.3) / 1.9) + .4 * bell(Math.hypot(a - 4.4, y + 3, z - 7.4) / 2.3) + .14 * bell(Math.hypot(x, y + 9.4, z - 9) / 1.8)))
    c = blend(c, beard, shaved * .55 * Math.min(1, Math.max(0, (-4.6 - y) / 1.6)) * Math.min(1, Math.max(0, z / 3)))
    c = blend(c, deep, .3 * bell(Math.hypot((a - 3.4) / 2.3, (y - .75) / 1.15)) + .3 * bell(Math.hypot(a - 1.35, (y + .1) * .8) / .8))
    // The edge of the jaw goes from the chin to its corner, and from there up to the lobe of the ear.
    const line = -7 - Math.max(0, z - .9) * .5, below = Math.min(1, Math.max(0, (line + .1 - y) / .5)), behind = y < -3.4 ? Math.min(1, Math.max(0, (.5 - z + (y + 7) * .1) / .9)) : 0
    return blend(c, under, Math.max(below, behind))
  }
  const mouth = [rgb(shade(lips, .82)), rgb(lips)] as const, hollow = rgb(shade(skin, .3, '#8a3a34')), scalp = rgb(shade(hair, .8))
  list.push(...paint(head, .34, (p, tag) => tag === 'upperLip' ? mouth[0] : tag === 'lowerLip' ? mouth[1] : tag === 'nostril' ? hollow : tag === 'scalp' ? scalp : flesh(p)))

  // Lines drawn along the edges of that skin: where the lips meet, and the lid over each eye.
  const seen = new Map<number, { a: number, b: number, tags: string[] }>()
  for (const { v, tag } of head.faces) for (const [a, b] of pairs(v)) { const e = seen.get(edge(a, b)); if (e) e.tags.push(tag); else seen.set(edge(a, b), { a, b, tags: [tag] }) }
  const line = (a: Point, b: Point, wide: (p: Point) => number, lift: number, color: string) => {
    const at = (p: Point, k: number): Point => [p[0], p[1] + wide(p) * k, p[2] + lift]
    list.push([outwards([at(a, -.25), at(b, -.25), at(b, .75), at(a, .75)], [0, 0, 0]), color])
  }
  for (const { a, b, tags } of seen.values()) {
    const p = head.points[a]!, q = head.points[b]!
    if (tags.includes('upperLip') && tags.includes('lowerLip')) line(p, q, ([x]) => .17 * Math.max(.35, 1 - Math.abs(x) / 4), .05, shade(lips, .42))
    if (tags.length === 1 && Math.min(p[1], q[1]) > -.42 && Math.max(p[1], q[1]) < 1.6 && p[2] > 5) line(p, q, ([x, y]) => .06 + .27 * Math.min(1, Math.max(0, (y + .4) / .8)) * (.75 + .25 * Math.min(1, Math.abs(x) / 4.4)), .05, '#33201f')
  }

  // An eye is a ball in its socket, with the iris painted around where it looks.
  const side: Facet[] = [], ball: Point = [3.38, -.08, 5.98], r = 1.98, look = unit([.05, -.02, 1]), right = unit(cross([0, 1, 0], look)), up = cross(look, right), n = 20
  const spot = (lean: number, a: number, lift = 0): Point => { const s = Math.sin(lean), c = Math.cos(lean), way = plus(plus([look[0] * c, look[1] * c, look[2] * c], right, Math.cos(a) * s), up, Math.sin(a) * s); return plus(ball, way, r + lift) }
  const band = (from: number, to: number, lift: number, color: (a: number, inner: boolean) => Point) => {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, corners = [spot(from, a, lift), spot(to, a, lift), spot(to, b, lift), spot(from, b, lift)]
      side.push([corners, [color(a, true), color(a, false), color(b, false), color(b, true)], corners.map(p => unit(minus(p, ball)))])
    }
  }
  const white = rgb('#f6f1ea'), dusk = rgb('#a9a0a6'), iris = [rgb(shade(eyes, .5)), rgb(shade(eyes, 1.45)), rgb(shade(eyes, .42))] as const, black = rgb('#0e0c10'), shut = (a: number) => Math.max(0, Math.sin(a)) ** 1.5
  band(.5, 1.5, 0, (a, inner) => blend(white, dusk, inner ? .55 * shut(a) : .75))
  band(.47, .54, .008, a => blend(iris[2], dusk, .1 * shut(a)))
  band(.225, .47, .01, (a, inner) => blend(blend(iris[1], iris[0], .5 + .5 * Math.sin(a)), iris[2], inner ? .3 : 0))
  band(.001, .225, .014, () => black)
  for (const [lean, a, size, tone] of [[.27, 1.05, .19, '#ffffff'], [.33, 4.1, .1, shade(eyes, 2)]] as const) {
    const c = spot(lean, a, .03)
    side.push([outwards(Array.from({ length: 8 }, (_, i) => plus(plus(c, right, Math.cos(i * .785) * size), up, Math.sin(i * .785) * size)), ball), tone])
  }

  // Brows, as blocks.
  const t = brows * 1.02
  side.push(...block([[3.9, 2.45, 9], [1.45, 1.95, 9.3], [1.35, 2.1 + t, 9.25], [3.9, 2.65 + t, 8.95], [5.75, 2.2 + t * .55, 7.55], [6.05, 1.65, 7.1]], [0, 0, -1.1], .16, shade(hair, .78, '#6a5a5e', .12)))

  // An ear: the rim, the hollow and the back, soft as the face.
  const ear: Record<string, Point> = {
    Ra: [6.5, .9, 2.4], Rb: [7.7, 1.75, 1.2], Rc: [8.75, 1.2, -.4], Rd: [8.85, -1, -1], Re: [8.1, -3.3, -.3], Rf: [7, -4.9, 1.2], Rg: [6.4, -4.3, 2], Ia: [6.8, .2, 2.1], Ib: [7.6, .85, 1.2], Ic: [8.2, .45, .05], Id: [8.2, -1.1, -.3], Ie: [7.6, -2.8, .3], If: [6.8, -3.6, 1.5],
    H: [6.5, -1.2, .7], Ba: [6.1, .6, -.6], Bb: [6.2, -1.2, -1.7], Bc: [6.1, -3.6, -.6],
  }
  const wedge = (tag: string, ...names: string[]) => names.map(o => ({ names: o.split(' '), tag }))
  const lobe = soften(shell(ear, [...wedge('rim', 'Ra Rb Ib', 'Ra Ib Ia', 'Rb Rc Ic', 'Rb Ic Ib', 'Rc Rd Id', 'Rc Id Ic', 'Rd Re Ie', 'Rd Ie Id', 'Re Rf If', 'Re If Ie', 'Rf Rg If'), ...wedge('hollow', 'Ia Ib H', 'Ib Ic H', 'Ic Id H', 'Id Ie H', 'Ie If H'), ...wedge('back', 'Ra Ba Rb', 'Rb Ba Rc', 'Ba Bb Rc', 'Rc Bb Rd', 'Rd Bb Re', 'Bb Bc Re', 'Re Bc Rf')]), 1)
  const rosy = blend(base, warm, .34 * blush), inside = rgb(shade(skin, .62, '#c0392b', .34))
  side.push(...paint(lobe, .25, (p, tag) => tag === 'hollow' ? blend(inside, rosy, Math.min(1, Math.max(0, (p[0] - 6.9) / 1.2))) : tag === 'back' ? blend(base, under, .4) : rosy))
  return [...list, ...mirrored(side)]
}

// Short hair, parted on the person's right and combed over: rows from the brow to the nape, each one
// from ear to ear, in big flat faces.
const rows: readonly (readonly Point[])[] = [
  [[-6.35, 1.4, 5.3], [-6.05, 5, 6.3], [-4.5, 7.7, 7.6], [-1.9, 9.6, 10.1], [2, 8.5, 10.9], [5.5, 5.1, 9.1], [6.75, 1.6, 5.5]],
  [[-7.1, 1.7, 2.9], [-7.05, 6.3, 3.9], [-4.7, 9.9, 4.6], [-1.3, 12.5, 6.9], [3, 11.7, 7.8], [6.9, 7.8, 6], [7.3, 1.9, 3]],
  [[-7.2, 2.2, -.6], [-7.5, 7, -.6], [-4.5, 11.1, -.3], [-.4, 13.1, 1.4], [4, 12.3, 1.8], [7.6, 7.9, .6], [7.3, 2.2, -.6]],
  [[-7, .2, -3.6], [-7.1, 5.7, -5], [-3.9, 10.2, -5.2], [.1, 11.8, -4.9], [4, 10.6, -5], [7.1, 5.9, -4.9], [7, .2, -3.6]],
  [[-6.1, -2.4, -4.2], [-5.8, 2.3, -7.7], [-3.1, 5.9, -9.4], [.1, 6.8, -10], [3.2, 5.9, -9.4], [5.8, 2.3, -7.7], [6.1, -2.4, -4.2]],
  [[-5.3, -4.6, -3.9], [-4.4, -2.8, -6.8], [-2.4, -1.3, -8.6], [0, -1, -9], [2.4, -1.3, -8.6], [4.4, -2.8, -6.8], [5.3, -4.6, -3.9]],
  [[-4.35, -6.5, -2.9], [-3.2, -6.9, -4.5], [-1.6, -7.1, -5.3], [0, -7.2, -5.5], [1.6, -7.1, -5.3], [3.2, -6.9, -4.5], [4.35, -6.5, -2.9]],
]
export function carveHair(hair: string): Facet[] {
  const centre: Point = [0, 1.5, -1], list: Facet[] = [], tones = [hair, shade(hair, 1.12), shade(hair, .93), shade(hair, 1.05, '#7a5f8a', .1), shade(hair, 1.2), shade(hair, .86, '#4a4a7a', .1)]
  let seed = 3
  const put = (...corners: Point[]) => list.push([outwards(corners, centre), tones[Math.floor(chance(seed++) * tones.length)]!])
  rows.slice(1).forEach((row, i) => row.slice(1).forEach((_, k) => {
    const a = rows[i]![k]!, b = rows[i]![k + 1]!, c = row[k + 1]!, d = row[k]!
    if ((i + k) % 2) { put(a, b, c); put(a, c, d) } else { put(a, b, d); put(b, c, d) }
  }))
  // The fringe has thickness: a front face, and the underside that goes back to the forehead.
  const lip: Point[] = [[-6, 4.7, 6.2], [-4.6, 7, 7.4], [-1.7, 8, 9.9], [1.9, 6.6, 10.5], [5.5, 3.3, 8.5]], root: Point[] = [[-5.8, 4.8, 5.4], [-4.3, 7, 6.2], [-1.5, 7.9, 7.2], [1.9, 6.7, 7.6], [5.2, 3.9, 6.7]], top = rows[0]!.slice(1, 6), dark = shade(hair, .72)
  for (let i = 0; i < 4; i++) {
    put(top[i]!, top[i + 1]!, lip[i + 1]!)
    put(top[i]!, lip[i + 1]!, lip[i]!)
    list.push([outwards([lip[i]!, lip[i + 1]!, root[i + 1]!, root[i]!], [0, 12, 6]), dark])
  }
  // The tip of the fringe folds into the temple, and in front of each ear a pointed sideburn.
  put(top[4]!, lip[4]!, rows[0]![6]!)
  list.push([outwards([lip[4]!, root[4]!, rows[0]![6]!], [6, 8, 4]), dark])
  for (const [s, k] of [[-1, 0], [1, 6]] as const) {
    const a = rows[0]![k]!, b = rows[1]![k]!, tip: Point = [s * 6.75, -2.3, 4.1], back: Point = [s * 7.05, -.4, 2.7]
    put(a, b, back)
    put(a, back, tip)
    if (s < 0) put(a, rows[0]![1]!, [-6.1, 3.2, 5.7])
  }
  // Locks over it: one along the parting, one that rises from the brow and one at the crown.
  const lock = (path: readonly Point[], widths: readonly number[], thick: number) => {
    const ring = path.map((p, i) => { const along = unit(minus(path[Math.min(path.length - 1, i + 1)]!, path[Math.max(0, i - 1)]!)), out = unit(minus(p, centre)), side = unit(cross(along, out)), w = widths[i]!; return w ? [plus(p, side, -w), plus(p, out, thick * Math.min(1, w)), plus(p, side, w), plus(p, out, -thick)] : [p] })
    ring.slice(1).forEach((row, i) => { const last = ring[i]!, middle = mean([...last, ...row]); last.forEach((a, k) => { const b = last[(k + 1) % 4]!, c = row[(k + 1) % row.length]!, d = row[k % row.length]!, tone = tones[Math.floor(chance(seed++) * 5)]!; if (row.length === 1) list.push([outwards([a, b, d], middle), tone]); else list.push([outwards([a, b, c], middle), tone], [outwards([a, c, d], middle), tone]) }) })
  }
  lock([[-3.9, 10.6, 1], [-3.4, 11.4, 4.8], [-1.6, 11, 8.6], [1, 9.6, 10.9], [4.2, 6.9, 10.7]], [.9, 1.7, 1.8, 1.4, 0], .5)
  lock([[1.8, 12.1, 1], [3.8, 11.7, 4.6], [5.6, 9.2, 7.1], [6.35, 6.1, 7.3], [6.6, 3, 5.7]], [1, 1.8, 1.7, 1.2, 0], .6)
  lock([[.3, 11.3, -2.2], [.7, 12.8, -3.5], [1.9, 13.6, -5.2]], [1.2, .9, 0], .6)
  return list
}

// Puts a head where the neck of a body holds it. `k` makes heads bigger or smaller.
export function drawFacets(body: Loft, facets: readonly Facet[], neck: Point, k: number, bone: number) {
  body.facets(facets.map(([corners, ...rest]): Facet => [corners.map(([x, y, z]): Point => [neck[0] + x * .01 * k, neck[1] + (y + 12.2) * .01 * k, neck[2] + (z + .4) * .01 * k]), ...rest]), bone)
}
