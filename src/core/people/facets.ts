import { Color } from 'three'
import { cross, minus, unit, type Facet, type Point } from '../shapes/loft'
import { shade } from './cloth'

export type { Facet, Point }

// Tools to cut heads, hair and hats in flat planes. Every plane has a single light of its own, so it
// looks flat even if its corners are not quite.
export type Tint = readonly [light: Point, deep: Point]
export const plus = (a: Point, b: Point, k = 1): Point => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const blend = (a: Point, b: Point, t: number) => plus(a, minus(b, a), t)
export const rgb = (color: string): Point => { const { r, g, b } = new Color(color); return [r, g, b] }
export const tint = (color: string, deep = shade(color, .5)): Tint => [rgb(color), rgb(deep)]
export const mean = (list: readonly Point[]) => list.reduce((sum, p) => plus(sum, p, 1 / list.length), [0, 0, 0] as Point)
export const normal = (corners: readonly Point[]) => unit(corners.reduce((sum, p, i) => plus(sum, cross(minus(p, corners[0]!), minus(corners[(i + 1) % corners.length]!, corners[0]!))), [0, 0, 0] as Point))
const flip = ([x, y, z]: Point): Point => [-x, y, z]
// The other way round, from the same corner.
export const turn = <T>([first, ...rest]: readonly T[]): readonly T[] => [first!, ...rest.reverse()]
export const chance = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }

// `tints` has one for all the corners or one for each, and `dim` how little light gets to them.
// Planes that look down or to the side are a little darker, so they tell apart in the shade as well.
export function plane(corners: readonly Point[], tints: Tint | readonly Tint[], dim: readonly number[] = [], out = normal(corners)): Facet {
  const side = Math.min(1, Math.max(0, .16 - .3 * out[1] + .2 * Math.abs(out[0]) - .1 * out[2])), each = typeof tints[0]![0] === 'number' ? undefined : tints as readonly Tint[]
  return [corners, corners.map((_, i) => { const [light, deep] = each?.[i] ?? tints as Tint; return blend(light, deep, Math.min(1, side + (dim[i] ?? 0))) }), corners.map(() => out)]
}
// The same on the other side of the head.
export const mirrored = (list: readonly Facet[]): Facet[] => list.map(([corners, color, normals]): Facet => {
  const other = turn(corners).map(flip), paints = typeof color === 'string' ? color : turn(color)
  return normals ? [other, paints, turn(normals).map(flip)] : [other, paints]
})
export const both = (list: readonly Facet[]): Facet[] => [...list, ...mirrored(list)]
// Corners in the order that makes a plane look away from `centre`.
export function away(corners: readonly Point[], centre: Point) {
  const n = normal(corners), to = minus(mean(corners), centre)
  return n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0 ? turn(corners) : corners
}

// Rows of corners joined into planes.
export const sheet = (rows: readonly (readonly Point[])[], tints: Tint, centre: Point, dims: readonly number[] = []): Facet[] => rows.slice(1).flatMap((row, i) => row.slice(1).map((c, k) => {
  const last = rows[i]!, corners = [last[k]!, last[k + 1]!, c, row[k]!], turned = away(corners, centre)
  return plane(turned, tints, turned === corners ? [dims[i] ?? 0, dims[i] ?? 0, dims[i + 1] ?? 0, dims[i + 1] ?? 0] : [dims[i] ?? 0, dims[i + 1] ?? 0, dims[i + 1] ?? 0, dims[i] ?? 0])
}))

// A rough ball of twenty planes: a curl, a bun, a pompon.
const g = (1 + Math.sqrt(5)) / 2, knobs: readonly Point[] = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(p => unit(p as unknown as Point))
const chips = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] as const
export function gem(at: Point, size: number | Point, tints: Tint, seed = 1, rough = .22): Facet[] {
  const [w, h, d] = typeof size === 'number' ? [size, size, size] : size
  const corners = knobs.map((p, i): Point => { const k = 1 + rough * (chance(seed * 13 + i) - .5); return [at[0] + p[0] * w * k, at[1] + p[1] * h * k, at[2] + p[2] * d * k] })
  return chips.map(list => plane(list.map(i => corners[i]!), tints))
}

// A lock or a cord along a path, as thick as `sizes` says at every point; 0 ends in a tip.
export function tube(path: readonly Point[], sizes: readonly (number | readonly [wide: number, thick: number])[], tints: Tint, sides = 6): Facet[] {
  let before: Point | undefined
  const loops = path.map((p, i): Point[] => {
    const along = unit(minus(path[Math.min(path.length - 1, i + 1)]!, path[Math.max(0, i - 1)]!)), first = unit(cross(Math.abs(along[1]) > .95 ? [0, 0, 1] : [0, 1, 0], along)), right = before && first[0] * before[0] + first[1] * before[1] + first[2] * before[2] < 0 ? plus([0, 0, 0], first, -1) : first, up = cross(along, right), size = sizes[i]!, [w, h] = typeof size === 'number' ? [size, size] : size
    // The same side all along, so that it does not twist.
    before = right
    return Array.from({ length: sides }, (_, k) => { const a = (k + .5) / sides * Math.PI * 2; return plus(plus(p, right, Math.cos(a) * w), up, Math.sin(a) * h) })
  })
  const list: Facet[] = []
  for (let i = 1; i < loops.length; i++) for (let k = 0; k < sides; k++) {
    const q = (k + 1) % sides, corners = [loops[i - 1]![k]!, loops[i - 1]![q]!, loops[i]![q]!, loops[i]![k]!].filter((p, j, all) => all.findIndex(o => Math.hypot(...minus(o, p)) < 1e-6) === j)
    if (corners.length > 2) list.push(plane(away(corners, mean([path[i - 1]!, path[i]!])), tints))
  }
  for (const [loop, next] of [[loops[0]!, path[1]!], [loops.at(-1)!, path.at(-2)!]] as const) if (Math.hypot(...minus(loop[0]!, loop[1]!)) > .01) list.push(plane(away(loop, next), tints))
  return list
}

// Rings one over the other, from the inside of the brim to the top of the hat. `lean` lowers them backwards.
export type Hoop = { y: number, w: number, front: number, back?: number, x?: number, z?: number, tint?: Tint }
export function hoops(list: readonly Hoop[], tints: Tint, lean = 0, sides = 12): Facet[] {
  const loops = list.map(({ y, w, front, back = front, x = 0, z = 0 }) => Array.from({ length: sides }, (_, k): Point => {
    const a = (k + .5) / sides * Math.PI * 2, c = Math.cos(a), at = z + c * (c > 0 ? front : back)
    return [x + Math.sin(a) * w, y + lean * at, at]
  }))
  return [...loops.slice(1).flatMap((loop, i) => loop.map((_, k) => { const q = (k + 1) % sides, last = loops[i]!; return plane([last[k]!, last[q]!, loop[q]!, loop[k]!], list[i + 1]!.tint ?? tints) })), plane(loops.at(-1)!, list.at(-1)!.tint ?? tints)]
}
