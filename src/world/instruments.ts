import { Euler, Group, Matrix4, Mesh, MeshLambertMaterial, type BufferGeometry } from 'three'
import { loft, type Loft, type Point, type Ring, type Row } from '../core/shapes/loft'

// A double bass, a guitar and an accordion, for the hands in play.ts. The guitar and the accordion are
// drawn where they hang on somebody of average height; the bass stands on its peg, with its strings
// towards +z.
const wood = new MeshLambertMaterial({ vertexColors: true })
const honey = '#d98f3c', amber = '#a8521f', dark = '#3a2219', cream = '#f3ead6', brass = '#e0b95c', red = '#b83a2c'

const smooth = (t: number) => t * t * (3 - 2 * t)
// Half width of a body at each height, softly from one mark to the next.
const profile = (marks: readonly (readonly [y: number, wide: number])[]) => (y: number) => {
  const i = Math.max(1, marks.findIndex(([at]) => at >= y)), [a, b] = [marks[i - 1]!, marks[i]!]
  return a[1] + (b[1] - a[1]) * smooth(Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))))
}
// A hollow body: two arched plates and the ribs between them. Heights go from `low` to `high`.
function box(body: Loft, wide: (y: number) => number, low: number, high: number, deep: number, [plate, ribs]: readonly [string, string], arch: number) {
  const n = 23, side = Array.from({ length: n }, (_, i) => low + (high - low) * (.5 - .5 * Math.cos(i / (n - 1) * Math.PI)))
  const loop = (inset: number, z: number): Point[] => {
    const at = (y: number) => { const w = Math.max(.002, wide(y) - inset), c = (low + high) / 2; return [w, c + (y - c) * (1 - inset / ((high - low) / 2))] as const }
    return [...side.map((y): Point => { const [w, h] = at(y); return [w, h, z] }), ...[...side].reverse().map((y): Point => { const [w, h] = at(y); return [-w, h, z] })]
  }
  const rows = (z: number, out: number): Row[] => [loop(.6 * wide((low + high) / 2), z + out * arch), loop(.03, z + out * arch * .5), loop(0, z)].map(points => ({ points, grip: 0 }))
  const half = deep / 2, middle: Row = { points: side.concat([...side].reverse()).map((y): Point => [0, y, half + arch]), grip: 0 }, back: Row = { points: middle.points.map(([x, y]): Point => [x, y, -half - arch * .6]), grip: 0 }
  body.skin([middle, ...rows(half, 1)], { color: plate, tone: ([x, y]) => .8 + .28 * (1 - Math.min(1, Math.hypot(x / wide(y), (y - (low + high) / 2) / (high - low) * 1.6))) })
  body.skin([{ points: loop(0, half), grip: 0 }, { points: loop(0, -half), grip: 0 }], { color: ribs })
  body.skin([...rows(-half, -.6).reverse(), back], { color: ribs })
  // A light line around the edge.
  body.skin([{ points: loop(.004, half + .001), grip: 0 }, { points: loop(.012, half + arch * .25), grip: 0 }], { color: dark })
}
const rod = (body: Loft, points: readonly Point[], w: number, color: string, d = w, n = 4) => body.rings(points.map((at, i): Ring => {
  const a = points[Math.max(0, i - 1)]!, b = points[Math.min(points.length - 1, i + 1)]!
  return { at, axis: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w, d, n }
}), { color, sides: 6 })
// A plate with square corners, thin along z.
const plate = (body: Loft, [x, y, z]: Point, w: number, h: number, d: number, color: string, n = 9) =>
  body.rings([-1, -.98, .98, 1].map((k): Ring => ({ at: [x, y + k * h, z], w: Math.abs(k) === 1 ? w * .9 : w, d: Math.abs(k) === 1 ? d * .5 : d, n, crease: Math.abs(k) < 1 })), { color, sides: 12 })
function finish(body: Loft) {
  const geometry: BufferGeometry = body.geometry()
  for (const name of ['uv', 'skinIndex', 'skinWeight']) geometry.deleteAttribute(name)
  const mesh = new Mesh(geometry, wood)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// How the bass leans on whoever plays it, from between the feet.
export const leaning = new Matrix4().makeRotationFromEuler(new Euler(-.11, -.5, .03, 'YXZ')).setPosition(.25, 0, .3)
// 1.85 m from the peg to the scroll.
export function doubleBass() {
  const body = loft(64, 64), wide = profile([[.17, .1], [.24, .27], [.42, .335], [.62, .27], [.76, .205], [.9, .22], [1.05, .25], [1.18, .2], [1.27, .09], [1.31, .05]])
  box(body, wide, .17, 1.31, .19, [amber, '#7d3a18'], .03)
  const front = .125
  rod(body, [[0, .18, 0], [0, 0, 0]], .012, '#3d4448')
  // Neck, fingerboard and scroll.
  rod(body, [[0, 1.27, .07], [0, 1.5, .085], [0, 1.72, .1]], .024, '#7d3a18', .022)
  body.rings([.84, .845, 1.3, 1.715, 1.72].map((y, i): Ring => ({ at: [0, y, front + .045 - (y - .84) * .03], w: i % 4 ? .036 - (y - .84) * .014 : .03, d: i % 4 ? .009 : .004, n: 4, crease: i % 4 > 0 })), { color: '#241a18', sides: 10 })
  rod(body, [[0, 1.71, .1], [0, 1.8, .085], [0, 1.86, .1], [0, 1.85, .135], [0, 1.82, .125]], .022, '#6d3216', .02)
  for (const side of [-1, 1]) for (const y of [1.755, 1.81]) rod(body, [[side * .02, y, .09], [side * .075, y + .004, .088]], .007, brass, .012)
  // Bridge, tailpiece, sound holes and four strings.
  body.rings([[0, .068], [.03, .05], [.092, .042], [.098, .036]].map(([z, w]): Ring => ({ at: [0, .705, front + z!], axis: [0, 0, 1], w: w!, d: .008, n: 5 })), { color: '#e6c58a', sides: 10 })
  body.rings([.3, .305, .52, .525].map((y, i): Ring => ({ at: [0, y, front + .028 + (y - .3) * .06], w: i % 3 ? .024 + (y - .3) * .07 : .02, d: .008, n: 4, crease: i % 3 > 0 })), { color: '#241a18', sides: 10 })
  for (const side of [-1, 1]) rod(body, [[side * .115, .56, front - .004], [side * .1, .6, front - .002], [side * .118, .67, front - .003], [side * .1, .74, front - .004], [side * .114, .78, front - .008]], .007, '#1d1311', .008)
  for (const i of [-1.5, -.5, .5, 1.5]) rod(body, [[i * .012, .52, front + .046], [i * .019, .705, front + .1], [i * .0125, 1.72, front + .022]], .0016, '#efe6d2')
  return finish(body)
}

// Across the chest, with the neck to the left and a little up. Its own drawing stands on its end.
export function guitar() {
  const body = loft(64, 64), wide = profile([[0, .06], [.035, .14], [.12, .186], [.22, .15], [.285, .124], [.36, .138], [.42, .134], [.465, .08], [.485, .03]])
  box(body, wide, 0, .485, .085, [honey, amber], .004)
  const front = .049
  const disc = (y: number, r: number, z: number, color: string) => body.rings([0, .001].map((k): Ring => ({ at: [0, y, z + k], axis: [0, 0, 1], w: k ? .0005 : r, d: k ? .0005 : r })), { color, sides: 16 })
  disc(.325, .053, front - .0005, cream)
  disc(.325, .044, front + .0005, '#2a1812')
  plate(body, [0, .115, front + .004], .066, .011, .006, dark)
  rod(body, [[0, .46, .02], [0, .62, .03], [0, .86, .034]], .025, amber, .014)
  body.rings([.375, .377, .858, .86].map((y, i): Ring => ({ at: [0, y, front + .001], w: i % 3 ? .027 : .02, d: i % 3 ? .005 : .002, n: 6, crease: i % 3 > 0 })), { color: '#2b1b17', sides: 10 })
  for (let i = 0; i < 11; i++) plate(body, [0, .43 + .42 * (1 - .88 ** i) / (1 - .88 ** 11) * 1.0, front + .0062], .026, .0014, .0008, '#d8d2c4')
  body.rings([.86, .864, .985, .99].map((y, i): Ring => ({ at: [0, y, .032 - (y - .86) * .25], w: i % 3 ? .034 : .028, d: .009, n: 6, crease: i % 3 > 0 })), { color: dark, sides: 10 })
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) { const y = .885 + i * .036; body.ball([side * .044, y, .024], .009, .008, .007, { color: cream }, 3) }
  for (let i = 0; i < 6; i++) { const k = (i - 2.5) * .0078; rod(body, [[k * 1.15, .118, front + .013], [k, .862, front + .009]], .0009, '#f3ecdc') }
  const mesh = finish(body), hung = new Group()
  // From standing on its end to lying across the lap.
  mesh.position.set(-.33, 1.045, .165)
  mesh.rotation.set(0, .16, -1.4)
  hung.add(mesh)
  return hung
}

// Metres of bellows between the two boxes.
const leather = (k: number) => .05 + .28 * k
// Where the left hand holds it.
export const farSide = (k: number) => leather(k) + .035
// Two boxes with keys and buttons, and the bellows between them.
export function accordion() {
  const middle = 1.13, deep = .215, tall = .215
  const cased = (x: number, w: number) => {
    const body = loft(64, 64)
    const shell = (at: number, k: number, crease = false): Ring => ({ at: [at, middle, deep], axis: [1, 0, 0], w: tall * k, d: .098 * k, n: 7, ...crease ? { crease } : {} })
    body.rings([shell(x - w, .01), shell(x - w, .93, true), shell(x - w + .006, 1, true), shell(x + w - .006, 1, true), shell(x + w, .93, true), shell(x + w, .01)], { color: red, sides: 24, tone: p => .86 + .2 * (p[1] - middle + tall) / tall / 2 })
    for (const k of [-1, 1]) body.rings([shell(x + k * (w - .012) - .004, 1.012), shell(x + k * (w - .012) + .004, 1.012)], { color: brass, sides: 24 })
    return body
  }
  const right = cased(-.12, .05)
  // The keyboard runs down the side of the right hand, facing outwards.
  plate(right, [-.192, middle, deep + .062], .02, tall * .98, .03, cream, 7)
  for (let i = 0; i < 13; i++) plate(right, [-.196, middle - tall * .9 + i * .0322, deep + .097], .017, .0008, .001, '#8a7a66')
  for (const i of [0, 1, 3, 4, 5, 7, 8, 10, 11]) plate(right, [-.188, middle - tall * .83 + i * .0322, deep + .099], .013, .008, .005, '#1d1715')
  for (let i = 0; i < 5; i++) plate(right, [-.12, middle - .1 + i * .05, deep + .099], .024, .007, .002, cream)
  const left = cased(.12, .044)
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) left.ball([.166, middle - .11 + i * .044, deep - .03 + k * .03], .006, .008, .008, { color: cream }, 3)
  for (let i = 0; i < 4; i++) plate(left, [.12, middle - .08 + i * .053, deep + .099], .02, .007, .002, cream)
  // Pleats one unit long, stretched as the bellows open.
  const folds = loft(64, 64), pleats = 9
  folds.rings(Array.from({ length: pleats * 2 + 1 }, (_, i): Ring => ({ at: [i / pleats / 2, middle, deep], axis: [1, 0, 0], w: i % 2 ? tall * .97 : tall * .88, d: i % 2 ? .092 : .074, n: 6, crease: true })), { sides: 20, color: '#2f4a55', tone: p => Math.abs(p[1] - middle) > tall * .9 ? 1.9 : 1 })
  // Straps over both shoulders.
  for (const side of [-1, 1]) rod(right, [[side * .1 - .03, middle + .15, deep - .07], [side * .118, 1.36, .1], [side * .12, 1.41, .0], [side * .11, 1.36, -.1], [side * .09, 1.2, -.085]], .016, dark, .005)
  const root = new Group(), far = finish(left), air = finish(folds)
  root.add(finish(right), far, air)
  return {
    root,
    // From shut to wide open, 0..1.
    open(k: number) {
      air.position.x = -.075
      air.scale.x = leather(k)
      far.position.x = leather(k) - .151
    },
  }
}

// Where an instrument waits for tonight.
export function stand(high: number, wide: number) {
  const body = loft(64, 64), iron = '#30383c'
  for (const side of [-1, 1]) { rod(body, [[side * wide, 0, .16], [side * wide * .5, high * .5, .02], [0, high, -.06]], .011, iron); rod(body, [[side * wide, .012, .16], [side * wide, .06, .2]], .011, iron) }
  rod(body, [[0, high * .7, -.03], [0, 0, -.24]], .011, iron)
  rod(body, [[-wide, .05, .16], [wide, .05, .16]], .011, iron)
  return finish(body)
}
