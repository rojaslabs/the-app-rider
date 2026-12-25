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
// `fold` moves the surface in or out by some metres: creases, muscles and seams, by place and direction.
// `dense` adds rings and sides in between, for what bends and creases.
// `flat` shows the planes of the surface: 0 is smooth and 1 is cut like a gem.
export type Skin = { dense?: boolean, flat?: number, fold?: (p: Point, out: Point) => number, page?: Page, color?: string, tone?: (p: Point) => number, mirror?: boolean, grip?: Grip, sides?: number, open?: boolean, facing?: Point }
export type Facet = readonly [corners: readonly Point[], color: string | readonly Point[], normals?: readonly Point[]]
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

// More rings between those given, along a curve that goes through all of them.
function flow(list: readonly Ring[], step: number): Ring[] {
  const deep = (r: Ring) => typeof r.d === 'number' ? [r.d, r.d] as const : r.d, far = (a: Ring, b: Ring) => Math.hypot(...minus(a.at, b.at)) + 1e-6
  const pulls = (grip: Grip) => typeof grip === 'number' ? [[grip, 1]] as const : [[grip[0], 1 - grip[2]], [grip[1], grip[2]]] as const
  return list.flatMap((a, i) => {
    const b = list[i + 1], n = b ? Math.min(12, Math.round(far(a, b) / step)) : 1
    if (!b || n < 2) return [a]
    const p = a.crease ? undefined : list[i - 1], q = b.crease ? undefined : list[i + 2], h = far(a, b), before = p ? far(p, a) : 0, after = q ? far(b, q) : 0
    const mix = (t: number, of: (r: Ring) => number) => {
      const y0 = of(a), y1 = of(b), m0 = p ? (y1 - of(p)) / (h + before) * h : y1 - y0, m1 = q ? (of(q) - y0) / (h + after) * h : y1 - y0
      return (2 * t ** 3 - 3 * t * t + 1) * y0 + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * y1 + (t ** 3 - t * t) * m1
    }
    return [a, ...Array.from({ length: n - 1 }, (_, k): Ring => {
      const t = (k + 1) / n, share = new Map<number, number>(), one = a.axis ?? [0, 1, 0], two = b.axis ?? [0, 1, 0]
      for (const [bone, w] of pulls(a.grip ?? 0)) share.set(bone, (share.get(bone) ?? 0) + w * (1 - t))
      for (const [bone, w] of pulls(b.grip ?? 0)) share.set(bone, (share.get(bone) ?? 0) + w * t)
      const [first, second] = [...share].sort((x, y) => y[1] - x[1])
      return {
        at: [mix(t, r => r.at[0]), mix(t, r => r.at[1]), mix(t, r => r.at[2])], w: Math.max(.0005, mix(t, r => r.w)), d: [Math.max(.0005, mix(t, r => deep(r)[0])), Math.max(.0005, mix(t, r => deep(r)[1]))],
        n: mix(t, r => r.n ?? 2), axis: add(add([0, 0, 0], one, 1 - t), two, t), ...a.v === undefined || b.v === undefined ? {} : { v: a.v + (b.v - a.v) * t },
        ...a.grip === undefined && b.grip === undefined ? {} : { grip: second ? [first![0], second[0], second[1] / (first![1] + second[1])] : first![0] },
      }
    })]
  })
}

// `fine` is for whoever is always on screen: that many times the detail of the sheet.
export function loft(across = 512, down = 1024, fine = 1) {
  const positions: number[] = [], normals: number[] = [], colors: number[] = [], uvs: number[] = [], joints: number[] = [], pulls: number[] = [], index: number[] = []
  const tint = new Color()
  // Away from the page, in a worker, there is another kind of canvas; in the tests, none.
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(across, down) : undefined
  const brush = (canvas?.getContext('2d', { willReadFrequently: true }) ?? undefined) as Brush | undefined
  if (canvas && brush) {
    canvas.width = across * fine
    canvas.height = down * fine
    brush.fillStyle = '#fff'
    brush.fillRect(0, 0, across * fine, down * fine)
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
      brush.scale(fine, fine)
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

  function skin(given: readonly Row[], { fold, flat = 0, page, color = '#ffffff', tone, mirror = false, open = false, facing }: Skin = {}) {
    const rows = fold ? given.map((row): Row => {
      const middle = row.points.reduce<Point>((sum, p) => add(sum, p, 1 / row.points.length), [0, 0, 0])
      return { ...row, points: row.points.map(p => { const out = unit(minus(p, middle)); return add(p, out, fold(p, out)) }) }
    }) : given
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
    // Outwards is away from the middle of each row; something flat has to say which way it faces.
    let outwards = 0
    const middles = rows.map(({ points }) => points.reduce<Point>((sum, p) => add(sum, p, 1 / m), [0, 0, 0]))
    const faces = rows.slice(1).map((row, i) => Array.from({ length: wraps }, (_, k) => {
      const q = (k + 1) % m, a = rows[i]!.points[k]!, b = rows[i]!.points[q]!, c = row.points[k]!, e = row.points[q]!
      const n = cross(minus(e, a), minus(c, b)), away = facing ?? minus(add(add(add(a, b), c), e), add(add(middles[i]!, middles[i]!), add(middles[i + 1]!, middles[i + 1]!)))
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
        if (flat) {
          // The diagonal changes sides from one square to the next, so they read as facets.
          for (const corners of (i + k) % 2 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]]) plane(flip * hand > 0 ? corners : [corners[0]!, corners[2]!, corners[1]!], flat)
          continue
        }
        if (flip * hand > 0) index.push(a, b, d, a, d, c)
        else index.push(a, d, b, a, c, d)
      }
      start = end
    }
  }
  // A face with corners of its own, copied from the smooth surface and turned towards its plane.
  function plane(corners: readonly number[], flat: number) {
    const at = (list: readonly number[], i: number, size = 3) => list.slice(i * size, i * size + size), [a, b, c] = corners.map(i => at(positions, i) as unknown as Point) as [Point, Point, Point]
    const n = unit(cross(minus(b, a), minus(c, a))), first = positions.length / 3
    if (!Number.isFinite(n[0]) || !Math.hypot(...n)) return
    for (const i of corners) {
      normals.push(...unit(add(add([0, 0, 0], at(normals, i) as unknown as Point, 1 - flat), n, flat)))
      positions.push(...at(positions, i))
      colors.push(...at(colors, i))
      joints.push(...at(joints, i, 4))
      pulls.push(...at(pulls, i, 4))
      uvs.push(...at(uvs, i, 2))
    }
    index.push(first, first + 1, first + 2)
  }
  const rings = (list: readonly Ring[], how: Skin = {}) => skin((how.dense ? flow(list, .0135) : list).map(ring => ({
    points: outline(ring, how.sides ?? 12), grip: ring.grip ?? how.grip ?? 0, ...ring.crease ? { crease: true } : {}, ...ring.v === undefined ? {} : { v: ring.v },
  })), how)
  function ball(at: Point, w: number, h: number, d: number, how: Skin = {}, turns = 5) {
    rings(Array.from({ length: turns + 1 }, (_, i): Ring => {
      const a = i / turns * Math.PI, r = Math.max(.001, Math.sin(a))
      return { at: [at[0], at[1] + Math.cos(a) * h, at[2]], w: w * r, d: d * r }
    }), { sides: 8, ...how })
  }
  // Faces one by one, counterclockwise when seen from outside: crisp and of a single colour, like a
  // cut gem, unless they bring a colour and a normal for each corner.
  function facets(list: readonly Facet[], grip: Grip | ((p: Point) => Grip)) {
    for (const [corners, color, round] of list) {
      const plain = unit(cross(minus(corners[1]!, corners[0]!), minus(corners[2]!, corners[0]!))), first = positions.length / 3
      for (const [i, p] of corners.entries()) {
        const n = round?.[i] ?? plain
        if (typeof color === 'string') { if (!i) tint.set(color) } else tint.setRGB(...color[i]!)
        const held = typeof grip === 'function' ? grip(p) : grip, [one, two, share] = typeof held === 'number' ? [held, 0, 0] : held
        positions.push(...p)
        normals.push(...n)
        colors.push(tint.r, tint.g, tint.b)
        joints.push(one, two, 0, 0)
        pulls.push(1 - share, share, 0, 0)
        uvs.push(3 / across, 3)
      }
      for (let i = 2; i < corners.length; i++) index.push(first, first + i - 1, first + i)
    }
  }
  // Both sides of the body: the second one is the first in the mirror.
  const pair = (make: (mirror: boolean) => void) => { make(false); make(true) }
  function geometry() {
    // The sheet is cut below the last page.
    const g = new BufferGeometry(), long = Math.ceil(Math.max(...heights) / 64) * 64
    for (let i = 1; i < uvs.length; i += 2) uvs[i]! /= long
    if (canvas && brush) {
      const kept = brush.getImageData(0, 0, across * fine, long * fine)
      canvas.height = long * fine
      brush.putImageData(kept, 0, 0)
    }
    for (const [name, list, size] of [['position', positions, 3], ['normal', normals, 3], ['color', colors, 3], ['uv', uvs, 2], ['skinWeight', pulls, 4]] as const) g.setAttribute(name, new Float32BufferAttribute(list, size))
    g.setAttribute('skinIndex', new Uint16BufferAttribute(joints, 4))
    g.setIndex(index)
    return g
  }
  return { page, skin, rings, ball, facets, pair, geometry, canvas }
}
export type Loft = ReturnType<typeof loft>
