import { cross, minus, unit, type Loft } from '../shapes/loft'
import { shade } from './cloth'
import { away, blend, both, mean, normal, plane, plus, rgb, tint, turn, type Facet, type Point, type Tint } from './facets'
import { dressHair, growBeard, type Beard, type Hair } from './hair'
import { drawGlasses, drawHat, type Hat } from './wear'

// Everybody in the valley has the same head, cut in a few flat planes: a wedge for a nose, brows like
// blocks, two ovals for eyes and one line for a mouth. What makes one different from the next goes on
// top of it: a few proportions, the hair, the beard and what they wear.
export type Face = {
  // Proportions, 1 on average.
  wide?: number, jaw?: number, chin?: number, nose?: number, cheeks?: number
  long?: number // from the eyes to the chin
  brows?: number // how thick
  tilt?: number // of the brows: worried below 0, stern above
  smile?: number // 0 is serious and 2 as wide as it gets
  lips?: string, lashes?: boolean, blush?: number, freckles?: boolean, stubble?: number
  age?: number // lines on the skin, 0..1
}
export type Cut = {
  skin: string, hair?: readonly [Hair, string], face?: Face, beard?: readonly [Beard, string]
  hat?: readonly [Hat, string], band?: string, glasses?: string
}

// Half of its corners, in centimetres from between the eyes: x to the person's left, y up and z forwards.
// The other half is the same in the mirror.
export const at: Readonly<Record<string, Point>> = {
  F0: [0, 7.01, 7.74], F1: [2.92, 6.97, 5.87], F2: [5.22, 6.48, 2.96], A0: [0, 3.81, 8.83], A1: [1.13, 3.81, 8.22], G1: [3.16, 3.89, 6.64], H1: [5.18, 3.4, 5.22], A2: [0, 1.98, 8.75], A3: [1.13, 2.02, 8.1], G2: [3.16, 2.15, 6.52], E1: [5.31, 1.86, 4.7],
  E2: [5.51, -.2, 4.54], E3: [5.31, -2.71, 5.1], R2: [1.26, -.28, 7.78], W: [1.82, -3.24, 7.98], N0: [0, 1.17, 8.67], N1: [.69, 1.17, 8.55], T0: [0, -3.04, 10.94], T1: [1.01, -3.16, 10.45], B0: [0, -4.25, 10.21], B1: [1.13, -4.37, 9.52], S0: [0, -4.54, 8.87], S1: [1.42, -4.54, 8.42],
  U0: [0, -6.36, 9.11], U1: [1.34, -6.32, 8.59], M: [2.71, -6.24, 7.17], L0: [0, -6.64, 8.99], L1: [1.34, -6.58, 8.46], O0: [0, -7.49, 8.87], O1: [1.26, -7.49, 8.46], K0: [0, -8.59, 8.63], K1: [1.46, -8.59, 8.14], C0: [0, -10.65, 8.63], C1: [1.9, -10.69, 7.94], D0: [0, -11.3, 7.25], D1: [1.62, -11.3, 7.13],
  Q: [3.32, -6.88, 6.68], J1: [4.37, -9.15, 5.31], J2: [5.75, -7.61, 1.13], J3: [5.27, -7.98, -.16], V0: [0, -10.77, 3.65], V1: [3.24, -10.69, 3.73],
  S2: [5.91, 1.86, 1.94], S3: [6.08, -.28, 1.5], S4: [6.16, -.32, .53], S5: [6.08, -1.94, .36], S6: [5.99, -4.5, .32],
  a0: [0, 8.22, 8.63], a1: [3.16, 7.78, 6.48], a2: [5.59, 6.97, 2.79], b0: [0, 10.25, 7.21], b1: [3.85, 9.6, 6.68], b2: [5.71, 9.84, 3.04], c0: [0, 11.34, 5.06], d0: [0, 11.79, .93], d1: [3.24, 11.42, .89], e0: [0, 11.3, -2.23], e1: [3.4, 11.14, -2.23], m2: [5.95, 8.63, -1.05], f0: [0, 9.72, -5.02], f1: [3.4, 9.4, -4.78],
  h0: [0, 6.08, -7.17], h1: [7.01, 5.35, 1.42], h2: [7.17, 5.75, -1.94], h3: [6.16, 5.67, -5.43], h4: [3.32, 5.95, -6.84], i1: [6.72, 1.66, 1.38], i2: [6.93, 1.62, -1.94], i3: [6.16, 1.38, -5.35], i4: [3.24, 1.05, -6.97], i0: [0, 1.3, -7.41], n: [6.72, 1.38, -.69],
  j2: [6.03, -2.55, -3.32], j3: [5.51, -2.79, -4.13], j4: [3.04, -3.4, -5.91], j0: [0, -3.4, -6.24], k2: [5.71, -4.25, -2.19], k3: [4.46, -6.08, -3.44], k4: [2.59, -6.97, -4.29], k0: [0, -7.21, -4.5], l4: [3.73, -5.99, -2.75], l5: [2.11, -6.56, -3.32], l0: [0, -6.72, -3.48],
  g0: [6.08, -.49, .53], g1: [6.93, 1.38, -.69], g2: [8.26, 1.46, -2.51], g3: [8.83, .2, -3.44], g4: [8.34, -2.55, -3.52], g5: [7.29, -4.29, -1.7], g6: [5.99, -4.5, .32], p0: [6.48, -.89, -.41], p1: [7.17, 0, -1.01], p2: [8.18, .2, -1.9], p3: [8.34, -.77, -2.35], p4: [7.98, -2.35, -2.23], p5: [6.97, -3.6, -1.13], p6: [6.36, -3.44, -.28], q1: [6.8, -.81, -1.54], q2: [6.36, -2.19, -.97], r1: [5.99, 1.05, -1.82], r2: [5.91, -.77, -3.04], r3: [5.71, -3.4, -2.51],
  t0: [1.13, 3.81, 8.46], t1: [3.16, 3.97, 6.93], t2: [5.22, 3.4, 5.47], t3: [5.39, 1.98, 4.9], t4: [3.16, 2.55, 7.05], t5: [1.13, 2.47, 8.42], t6: [1.09, 3.89, 7.7], t7: [3.16, 4.05, 6.08], t8: [5.18, 3.48, 4.46], t9: [5.43, 1.7, 4.05], u8: [3.16, 2.15, 6.16], u9: [1.09, 2.07, 7.7],
}
// Its planes, by the names of their corners. Those that start with = go on straight across the middle.
export const planes = {
  skin: `F0 F1 G1 A1 A0,F1 F2 H1 G1,F2 S2 E1 H1,A0 A1 A3 A2,A1 G1 G2 A3,G1 H1 E1 G2,A2 A3 N1 N0,A3 G2 R2,G2 E1 E2 R2,R2 E2 E3 W,N1 A3 R2,N1 R2 W T1,=N0 N1 T1 T0,=T0 T1 B1 B0,T1 W B1,=B0 B1 S1 S0,B1 W S1,
    =S0 S1 U1 U0,S1 W M U1,=L0 L1 O1 O0,L1 M O1,=O0 O1 K1 K0,=K0 K1 C1 C0,W E3 Q,E3 J1 Q,W Q M,M Q K1 O1,Q J1 C1 K1,=C0 C1 D1 D0,C1 J1 V1 D1,J1 J2 J3 V1,=D0 D1 V1 V0,
    E1 S2 S3 E2,E3 E2 S3 S4 S5,E3 S5 S6 J2 J1,S6 J3 J2,S6 k2 J3,k2 k3 J3,S5 r3 k2 S6,S4 r1 r2 S5,S5 r2 r3`,
  mouth: '=U0 U1 L1 L0,U1 M L1',
  ear: 'g0 g1 p1 p0,g1 g2 p2 p1,g2 g3 p3 p2,g3 g4 p4 p3,g4 g5 p5 p4,g5 g6 p6 p5,g6 g0 p0 p6,g0 r1 g1,g1 r1 g2,g2 r1 r2 g3,g3 r2 r3 g4,g4 r3 g5,g5 r3 g6',
  hollow: 'p0 p1 q1,p1 p2 q1,p2 p3 q1,p3 p4 q1,q1 p4 q2,p4 p5 q2,p5 p6 q2,p6 p0 q2,p0 q1 q2',
  hair: `a0 b0 b1 a1,b0 c0 d1 b1,c0 d0 d1,b1 d1 b2,d1 m2 b2,d0 e0 e1 d1,d1 e1 m2,e1 f1 m2,e0 f0 f1 e1,b1 b2 a2 a1,b2 h1 a2,b2 m2 h2 h1,m2 f1 h3 h2,f1 h4 h3,f0 h0 h4 f1,
    h1 h2 i2 i1,h2 h3 i3 i2,h3 h4 i4 i3,h4 h0 i0 i4,i2 i3 j3 j2,i3 i4 j4 j3,i4 i0 j0 j4,j2 j3 k3 k2,j3 j4 k4 k3,j4 j0 k0 k4,a2 h1 S2 F2,h1 i1 S3 S2,i1 n S4 S3,i1 i2 n`,
  under: 'a0 a1 F1 F0,a1 a2 F2 F1,k3 k4 l5 l4,k4 k0 l0 l5,S4 n i2 r1,i2 j2 r2,i2 r2 r1,j2 k2 r3,j2 r3 r2',
  brow: 't0 t1 t4 t5,t1 t2 t3 t4,t0 t6 t7 t1,t1 t7 t8 t2,t2 t8 t9 t3,t3 t9 u8 t4,t4 u8 u9 t5,t5 u9 t6 t0',
} as const
type Tag = keyof typeof planes
// Corners where less light gets in: under the hair, the brows, the nose and the jaw, and behind the ears.
const dim: Readonly<Record<string, number>> = {
  F0: .3, F1: .3, F2: .25, A2: .1, A3: .4, G2: .5, E1: .3, R2: .3, W: .15, S0: .55, S1: .5, B0: .15, B1: .2, M: .15, V0: 1, V1: .9, J3: .6, k2: .8, k3: .6, r1: .7, r2: .8, r3: .8,
  q1: .7, q2: .9, p1: .3, p2: .25,
}

// Names of the corners of every plane, all counterclockwise from outside: each one turns the ones beside it.
function wind(lists: readonly (readonly string[])[]): readonly (readonly string[])[] {
  const done = new Map<number, readonly string[]>(), edges = new Map<string, number[]>(), pairs = (o: readonly string[]) => o.map((a, i) => [a, o[(i + 1) % o.length]!] as const), key = (a: string, b: string) => a < b ? `${a} ${b}` : `${b} ${a}`
  lists.forEach((list, i) => { for (const [a, b] of pairs(list)) edges.set(key(a, b), [...edges.get(key(a, b)) ?? [], i]) })
  const centre: Point = [0, 0, -1], facing = (list: readonly string[]) => { const corners = list.map(n => at[n]!), out = unit(minus(mean(corners), centre)), n = normal(corners); return n[0] * out[0] + n[1] * out[1] + n[2] * out[2] }
  // The plane that looks most clearly outwards goes first, and then whatever is left loose.
  for (const start of lists.map((list, i) => [Math.abs(facing(list)), i] as const).sort((a, b) => b[0] - a[0]).map(o => o[1])) {
    if (done.has(start)) continue
    done.set(start, facing(lists[start]!) < 0 ? turn(lists[start]!) : lists[start]!)
    for (const queue = [start]; queue.length;) for (const [a, b] of pairs(done.get(queue.pop()!)!)) for (const i of edges.get(key(a, b))!) if (!done.has(i)) {
      done.set(i, pairs(lists[i]!).some(([c, d]) => c === a && d === b) ? turn(lists[i]!) : lists[i]!)
      queue.push(i)
    }
  }
  return lists.map((_, i) => done.get(i)!)
}
const parse = (tags: readonly Tag[]) => {
  const list = tags.flatMap(tag => planes[tag].split(',').map(o => { const text = o.trim(), flat = text.startsWith('='); return { tag, flat, names: text.slice(flat ? 1 : 0).split(' ') } })), turned = wind(list.map(o => o.names))
  return list.map((o, i) => ({ ...o, names: turned[i]! }))
}
export const sides = [parse(['skin', 'mouth', 'hair', 'under']), parse(['ear', 'hollow']), parse(['brow'])].flat()

// Moves one corner of the base to where this face has it.
const soft = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
function reshape(name: string, [x, y, z]: Point, { jaw = 1, chin = 1, nose = 1, cheeks = 1, brows = 1, tilt = 0, smile = 1, lips }: Face): Point {
  if (/^[tu]\d$/.test(name)) {
    const middle = 3.2 - .08 * (x - 3.2)
    return [x, middle + (y - middle) * (.45 + .55 * brows) + .3 * tilt * (x - 3), z]
  }
  if (/^[TB]\d$/.test(name)) return [x * (.5 + .5 * nose), y - .9 * (nose - 1) * (name[0] === 'B' ? 1 : .8), 8.5 + (z - 8.5) * nose]
  if (name === 'W') return [x * (.7 + .3 * nose), y, z]
  if (name === 'M') return [x + .3 * (smile - 1), y + .62 * (smile - 1), z - .12 * (smile - 1)]
  if (name === 'E3' || name === 'Q') { x += 1.1 * (cheeks - 1); z += 1.4 * (cheeks - 1) }
  // A fuller lower lip.
  if (lips && name[0] === 'O') { y -= .16; z += .12 }
  const low = soft((-3 - y) / 5), end = soft((-8.4 - y) / 1.8)
  return /^[A-Z]/.test(name) ? [x * (1 + (jaw - 1) * low), y - 2.6 * (chin - 1) * end, z + 2.4 * (chin - 1) * end] : [x, y, z]
}

// The neck does not grow with the head: it has to fit in the same collar. Rings from inside the head down.
const collar: readonly (readonly Point[])[] = [
  [[0, -3.81, 3.56], [1.3, -3.81, 3.56], [3.44, -3.81, 2.02], [4.7, -3.81, -.2], [4.21, -3.81, -2.63], [2.35, -3.81, -3.4], [0, -3.81, -3.56]],
  [[0, -10.89, 4.21], [1.34, -10.89, 4.21], [3.56, -10.77, 2.35], [4.9, -10.69, -.2], [4.5, -10.61, -3.44], [2.59, -10.61, -4.86], [0, -10.61, -5.18]],
  [[0, -15.55, 3.48], [1.38, -15.55, 3.48], [3.73, -15.55, 2.27], [5.1, -15.55, -.41], [4.78, -15.55, -4.13], [2.83, -15.55, -5.91], [0, -15.55, -6.32]],
  [[0, -22.03, 3.97], [1.62, -22.03, 3.97], [5.27, -22.03, 2.02], [7.9, -22.03, -.61], [7.09, -22.03, -4.46], [3.65, -22.03, -6.48], [0, -22.03, -6.8]],
]
const shadow = [[1, 1, 1, .9, .7, .7, .7], [.75, .75, .6, .3, 0, 0, 0], [.3, .3, .25, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]]
const fleshOf = (skin: string): Tint => tint(skin, shade(skin, .72, '#d2561a', .42))
export function carveNeck(skin: string): Facet[] {
  const flesh = fleshOf(skin)
  return both(collar.slice(1).flatMap((row, i) => row.slice(1).map((p, k) => {
    const last = collar[i]!, corners = [last[k]!, last[k + 1]!, p, row[k]!], turned = away(corners, [0, mean(corners)[1], -1]), over = shadow[i]!, under = shadow[i + 1]!
    return plane(turned, flesh, turned === corners ? [over[k]!, over[k + 1]!, under[k + 1]!, under[k]!] : [over[k]!, under[k]!, under[k + 1]!, over[k + 1]!])
  })))
}

export function carveHead({ skin, hair: [style, color] = ['none', skin], face: given = {}, beard, hat, band, glasses }: Cut): Facet[] {
  // With lashes, thinner brows and a softer jaw unless somebody says otherwise.
  const lashes = given.lashes ?? !!given.lips, face = lashes ? { ...given, brows: given.brows ?? .5, jaw: (given.jaw ?? 1) * .93, chin: given.chin ?? .85, nose: (given.nose ?? 1) * .88 } : given
  const { wide: girth = 1, long = 1, blush = 0, stubble = 0, lips, age = 0 } = face, wide = 1 + .7 * (girth - 1), cut = dressHair(style, tint(color), !!hat, hat?.[0] === 'kerchief' ? .84 : undefined)
  const flesh = fleshOf(skin), dark = shade(color, .5), bald = (names: readonly string[]) => cut.bald?.(names) ?? false
  const tones: Record<Tag, Tint> = { skin: flesh, ear: flesh, hollow: flesh, mouth: tint(shade(skin, .3, '#4a1a10', .5), '#1c0b08'), hair: tint(color, dark), under: tint(dark, dark), brow: tint(shade(cut.brow ?? color, .72), shade(cut.brow ?? color, .5)) }
  const red = rgb(lips ?? skin), warm = rgb(shade(skin, .92, '#e0403a', .4)), growth = rgb(shade(beard?.[1] ?? color, .8))
  const spots = new Map(Object.entries(at).map(([name, p]) => [name, cut.move(name, reshape(name, p, face))]))
  // The colour of one corner: rosy cheeks, or a beard of two days.
  const paint = (name: string): Tint => {
    const rosy = 'E3 Q'.includes(name) ? .5 * blush : name === 'W' || name === 'T0' ? .22 * blush : 0, rough = /^(M|K|C|O|J1|D|Q|U)/.test(name) ? .3 * stubble : /^(S|J2|V)/.test(name) ? .16 * stubble : 0
    return rosy || rough ? [blend(blend(flesh[0], warm, Math.min(1, rosy)), growth, rough), flesh[1]] : flesh
  }
  const list = sides.filter(({ tag }) => cut.ears !== false || tag !== 'ear' && tag !== 'hollow').map(({ tag, flat, names }): Facet => {
    const corners = names.map(n => spots.get(n)!), n = normal(corners), out: Point = flat ? unit([0, n[1], n[2]]) : n, skinned = (tag === 'hair' || tag === 'under') && bald(names)
    if (tag === 'skin' && names.some(o => o[0] === 'O') && names.some(o => o[0] === 'L')) {
      if (lips) return plane(corners, [red, rgb(shade(lips, .6))], [], out)
      // In the middle of a beard only the lip shows.
      if (beard?.[0] === 'full') return plane(corners, tint(shade(skin, .8, '#b0402e', .35)), [], out)
    }
    if (tag === 'skin') return plane(corners, names.map(paint), names.map(o => (dim[o] ?? 0) * (o[0] === 'F' && (cut.bald?.(['a0', 'a1', o]) ?? false) && !hat ? .2 : 1)), out)
    return plane(corners, skinned ? flesh : tones[tag], tag === 'hair' || skinned ? [] : names.map(o => dim[o] ?? 0), out)
  })

  // An eye is an oval button that lies on its plane.
  const eye: Point = [2.98, 0, 6.72], across: Point = [.65, 0, -.34], out = unit([.34, 0, .65]), n = 18
  const on = (x: number, y: number, lift: number): Point => plus(plus(plus(eye, across, x), [0, 1.02, 0], y), out, lift)
  const ring = (k: number, lift: number) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return on(Math.cos(a) * k, Math.sin(a) * k, lift) })
  const rim = ring(1, -.3), edge = ring(1, 0), top = ring(.84, .09), black = '#1d120d'
  list.push([top, black], ...rim.flatMap((p, i): Facet[] => { const j = (i + 1) % n; return [[[p, rim[j]!, edge[j]!, edge[i]!], black], [[edge[i]!, edge[j]!, top[j]!, top[i]!], shade(black, 1.8)]] }))
  if (lashes) list.push([[on(.5, .98, .12), on(1.02, .32, .12), on(1.95, 1.2, .02), on(1, 1.12, .1)], black])

  // What is drawn on the skin, a hair over it.
  const over = (a: string, b: string, t: number, lift = .07): Point => { const p = blend(spots.get(a)!, spots.get(b)!, t); return plus(p, unit(minus(p, [0, p[1], 0])), lift) }
  const stroke = (from: Point, to: Point, thick: number, color: Tint): Facet => { const side = unit(cross(minus(to, from), [0, 0, 1])), mid = blend(from, to, .5); return plane(away([from, plus(mid, side, thick), to, plus(mid, side, -thick)], [0, 0, 0]), color) }
  const line = tint(shade(skin, .72, '#8a3a24', .3))
  if (lips) list.push(plane(away([over('U0', 'S0', 0), over('U1', 'S1', 0), over('U1', 'S1', .42), over('U0', 'S0', .3)], [0, 0, 0]), [red, red]), plane(away([over('U1', 'S1', 0), over('M', 'W', 0), over('U1', 'S1', .42)], [0, 0, 0]), [red, red]))
  if (age > .4) list.push(stroke(over('W', 'Q', .1), over('Q', 'M', .45), .11 * age, line), stroke(over('G2', 'R2', .95, .1), over('E2', 'E3', .3, .1), .09 * age, line))
  if (age > .7) list.push(stroke(over('F0', 'A0', .42), over('F1', 'G1', .35), .1, line))
  if (face.freckles) for (const [i, [a, b, t]] of ([['W', 'E3', .3], ['W', 'E3', .55], ['W', 'R2', .3], ['R2', 'E3', .55], ['W', 'Q', .22]] as const).entries()) { const p = over(a, b, t, .06), s = .17 + .05 * (i % 2); list.push(plane(away([plus(p, [s, 0, -.4 * s]), plus(p, [0, s, 0]), plus(p, [-s, 0, .4 * s]), plus(p, [0, -s, 0])], [0, 0, 0]), line)) }

  if (beard) list.push(...growBeard(beard[0], tint(beard[1]), sides.filter(({ tag }) => tag === 'skin').map(({ names }) => names), spots))
  if (glasses) list.push(...drawGlasses(tint(glasses)))
  // Wider or longer as a whole, with everything on it.
  return [...both([...list, ...cut.half]), ...cut.whole, ...hat ? drawHat(hat, band) : []].map(([corners, ...rest]): Facet => [corners.map(([x, y, z]): Point => [x * wide, y < 0 ? y * long : y, z]), ...rest])
}

// Puts a head on a body, at the top of the neck. `k` makes it bigger or smaller, and the neck bends between chest and head.
export function drawHead(body: Loft, cut: Cut, neck: Point, k: number, [chest, head]: readonly [number, number]) {
  const lift = 12.2 * (cut.face?.long ?? 1), thin = Math.min(k, 1.14) * (cut.face?.lashes ?? cut.face?.lips ? .88 : 1), grip = (p: Point) => [chest, head, Math.min(1, Math.max(0, (p[1] - neck[1] + .07) / .07))] as const
  body.facets(carveHead(cut).map(([corners, ...rest]): Facet => [corners.map(([x, y, z]): Point => [neck[0] + x * .01 * k, neck[1] + (y + lift) * .01 * k, neck[2] + (z + .4) * .01 * k]), ...rest]), grip)
  body.facets(carveNeck(cut.skin).map(([corners, ...rest]): Facet => [corners.map(([x, y, z]): Point => [neck[0] + x * .01 * thin, neck[1] + (y + 12.2) * .01 * (y > -5 ? k : 1.1), neck[2] + (z + .4) * .01 * thin]), ...rest]), grip)
}
