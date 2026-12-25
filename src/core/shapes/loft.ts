import { BufferGeometry, Color, Float32BufferAttribute, Uint16BufferAttribute } from 'three'

// Smooth bodies with crisp edges where they are asked for: rows of points joined into a skin, each row
// held by one bone or two, and a small painted page for what needs detail.
export type Point = readonly [x: number, y: number, z: number]
// One bone, or two and how much the second one pulls.
export type Grip = number | readonly [first: number, second: number, share: number]
export type Row = { points: readonly Point[], grip: Grip, crease?: boolean, v?: number }
// Half width, and half depth towards the front and the back. `n` squares the corners (2 is an ellipse).
export type Ring = { at: Point, w: number, d: number | readonly [front: number, back: number], n?: number, axis?: Point, grip?: Grip, crease?: boolean, v?: number }
export type Page = readonly [x: number, y: number, wide: number, tall: number]
export type Skin = { page?: Page, color?: string, tone?: (p: Point) => number, mirror?: boolean, grip?: Grip, sides?: number, open?: boolean }
type Brush = CanvasRenderingContext2D

const add = (a: Point, b: Point, k = 1): Point => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const cross = (a: Point, b: Point): Point => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: Point): Point => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const minus = (a: Point, b: Point) => add(a, b, -1)

// The outline of a slice, starting at the back so that is where the page closes: a = 0 is the front.
export function outline({ at, w, d, n = 2, axis = [0, 1, 0] }: Ring, sides: number): Point[] {
  const up = unit(axis), [front, back] = typeof d === 'number' ? [d, d] : d
  const lean = Math.abs(up[2]) > .9 ? [0, 1, 0] as const : [0, 0, 1] as const, along = lean[0] * up[0] + lean[1] * up[1] + lean[2] * up[2]
  const f = unit(add(lean, up, -along)), s = cross(up, f)
  const bent = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / n)
  return Array.from({ length: sides }, (_, i) => {
    const a = (i / sides * 2 - 1) * Math.PI, x = bent(Math.sin(a)) * w, z = bent(Math.cos(a))
    return add(add(at, s, x), f, z * (z > 0 ? front : back))
  })
}

export function loft(across = 512, down = 1024) {
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], uvs: number[] = [], joints: number[] = [], pulls: number[] = [], index: number[] = []
  const tint = new Color()
  // Away from the page, in a worker, there is another kind of canvas; in the tests, none.
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(across, down) : undefined
  const brush = (canvas?.getContext('2d', { willReadFrequently: true }) ?? undefined) as Brush | undefined
  if (canvas && brush) {
    canvas.width = across
    canvas.height = down
    brush.fillStyle = '#fff'
    brush.fillRect(0, 0, across, down)
  }
  // Each page goes where it leaves the sheet shortest, in steps of 8. The first corner stays white, for
  // the parts without a page.
  const heights = new Array<number>(across / 8).fill(0)
  heights[0] = 8
  function page(wide: number, tall: number, paint: (brush: Brush, wide: number, tall: number) => void): Page {
    const n = Math.ceil(wide / 8)
    let left = 0, top = Infinity
    for (let i = 0; i + n <= heights.length; i++) { const under = Math.max(...heights.slice(i, i + n)); if (under < top) { top = under; left = i } }
    if (top + tall > down) throw new Error('No room left on the sheet')
    heights.fill(top + tall, left, left + n)
    const at: Page = [left * 8, top, wide, tall]
    if (brush) {
      brush.save()
      brush.beginPath()
      brush.rect(...at)
      brush.clip()
      brush.translate(at[0], at[1])
      brush.lineCap = brush.lineJoin = 'round'
      paint(brush, wide, tall)
      brush.restore()
    }
    return at
  }

  function skin(rows: readonly Row[], { page, color = '#ffffff', tone, mirror = false, open = false }: Skin = {}) {
    const m = rows[0]!.points.length, wraps = open ? m - 1 : m, cols = open ? m : m + 1
    // How far down the page each row is, by the way along the middle column.
    const way = [0]
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1]!.points, b = rows[i]!.points
      let sum = 0
      for (let k = 0; k < m; k += Math.max(1, m >> 2)) sum += Math.hypot(...minus(a[k]!, b[k]!))
      way.push(way[i - 1]! + sum)
    }
    const whole = way.at(-1)! || 1, base = tint.set(page ? '#ffffff' : color).clone()
    // Outwards is away from the middle of each row.
    let outwards = 0
    const middles = rows.map(({ points }) => points.reduce<Point>((sum, p) => add(sum, p, 1 / m), [0, 0, 0]))
    const faces = rows.slice(1).map((row, i) => Array.from({ length: wraps }, (_, k) => {
      const q = (k + 1) % m, a = rows[i]!.points[k]!, b = rows[i]!.points[q]!, c = row.points[k]!, e = row.points[q]!
      const n = cross(minus(e, a), minus(c, b)), away = minus(add(add(add(a, b), c), e), add(add(middles[i]!, middles[i]!), add(middles[i + 1]!, middles[i + 1]!)))
      outwards += n[0] * away[0] + n[1] * away[1] + n[2] * away[2]
      return n
    }))
    const flip = outwards < 0 ? -1 : 1, hand = mirror ? -1 : 1
    let start = 0
    for (let end = 1; end < rows.length; end++) {
      if (end < rows.length - 1 && !rows[end]!.crease) continue
      const first = positions.length / 3
      for (let i = start; i <= end; i++) {
        const { points, grip, v = way[i]! / whole } = rows[i]!, [one, two, share] = typeof grip === 'number' ? [grip, 0, 0] : grip
        for (let k = 0; k < cols; k++) {
          const p = points[k % m]!
          let n: Point = [0, 0, 0]
          for (const [r, c] of [[i - 1, k - 1], [i - 1, k], [i, k - 1], [i, k]] as const) if (r >= start && r < end) {
            const face = open ? faces[r]![c] : faces[r]![(c + m) % m]
            if (face) n = add(n, face, flip)
          }
          n = unit(n)
          positions.push(p[0] * hand, p[1], p[2])
          normals.push(n[0] * hand, n[1], n[2])
          const shade = tone?.(p) ?? 1
          colors.push(base.r * shade, base.g * shade, base.b * shade)
          joints.push(one, two, 0, 0)
          pulls.push(1 - share, share, 0, 0)
          if (page) uvs.push((page[0] + 1 + k / (cols - 1) * (page[2] - 2)) / across, page[1] + 1 + Math.min(1, Math.max(0, v)) * (page[3] - 2))
          else uvs.push(3 / across, 3)
        }
      }
      for (let i = 0; i < end - start; i++) for (let k = 0; k < cols - 1; k++) {
        const a = first + i * cols + k, b = a + 1, c = a + cols, d = c + 1
        if (flip * hand > 0) index.push(a, b, d, a, d, c)
        else index.push(a, d, b, a, c, d)
      }
      start = end
    }
  }
  const rings = (list: readonly Ring[], how: Skin = {}) => skin(list.map(ring => ({
    points: outline(ring, how.sides ?? 12), grip: ring.grip ?? how.grip ?? 0, ...ring.crease ? { crease: true } : {}, ...ring.v === undefined ? {} : { v: ring.v },
  })), how)
  function ball(at: Point, w: number, h: number, d: number, how: Skin = {}, turns = 5) {
    rings(Array.from({ length: turns + 1 }, (_, i): Ring => {
      const a = i / turns * Math.PI, r = Math.max(.001, Math.sin(a))
      return { at: [at[0], at[1] + Math.cos(a) * h, at[2]], w: w * r, d: d * r }
    }), { sides: 8, ...how })
  }
  // Both sides of the body: the second one is the first in the mirror.
  const pair = (make: (mirror: boolean) => void) => { make(false); make(true) }
  function geometry() {
    // The sheet is cut below the last page.
    const g = new BufferGeometry(), long = Math.ceil(Math.max(...heights) / 64) * 64
    for (let i = 1; i < uvs.length; i += 2) uvs[i]! /= long
    if (canvas && brush) {
      const kept = brush.getImageData(0, 0, across, long)
      canvas.height = long
      brush.putImageData(kept, 0, 0)
    }
    for (const [name, list, size] of [['position', positions, 3], ['normal', normals, 3], ['color', colors, 3], ['uv', uvs, 2], ['skinWeight', pulls, 4]] as const) g.setAttribute(name, new Float32BufferAttribute(list, size))
    g.setAttribute('skinIndex', new Uint16BufferAttribute(joints, 4))
    g.setIndex(index)
    return g
  }
  return { page, skin, rings, ball, pair, geometry, canvas }
}
export type Loft = ReturnType<typeof loft>
