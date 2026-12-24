import { BufferAttribute, BufferGeometry, Color } from 'three'

// Cheap shapes gathered in one mesh with a colour on every corner.
export function sketch() {
  const positions: number[] = [], colors: number[] = [], index: number[] = [], tint = new Color()
  function add(points: readonly number[], faces: readonly number[], color: string, shade = 1) {
    const base = positions.length / 3
    tint.set(color).multiplyScalar(shade)
    positions.push(...points)
    for (let i = 0; i < points.length; i += 3) colors.push(tint.r, tint.g, tint.b)
    for (const i of faces) index.push(base + i)
  }
  function cone(x: number, y: number, z: number, r: number, h: number, turn: number, color: string, sides = 6) {
    const points = [x, y + h, z], faces: number[] = []
    for (let k = 0; k < sides; k++) {
      const a = turn + k / sides * Math.PI * 2
      points.push(x + r * Math.sin(a), y, z + r * Math.cos(a))
      faces.push(0, k + 1, (k + 1) % sides + 1)
    }
    add(points, faces, color)
  }
  // Two rings between a top and a bottom point: a crown.
  function crown(x: number, y: number, z: number, r: number, h: number, turn: number, color: string) {
    const points = [x, y + h, z], faces: number[] = [], sides = 6
    for (const [t, wide] of [[.72, .78], [.3, 1]] as const) for (let k = 0; k < sides; k++) {
      const a = turn + (k + (t > .5 ? .5 : 0)) / sides * Math.PI * 2, push = r * wide * (.85 + .3 * Math.abs(Math.sin(a * 3 + x)))
      points.push(x + push * Math.sin(a), y + h * t, z + push * Math.cos(a))
    }
    points.push(x, y, z)
    for (let k = 0; k < sides; k++) {
      const n = (k + 1) % sides, a = 1 + k, b = 1 + n, c = 1 + sides + k, d = 1 + sides + n
      faces.push(0, a, b, a, c, d, a, d, b, c, 2 * sides + 1, d)
    }
    add(points, faces, color)
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, color: string) {
    const c = Math.cos(yaw), s = Math.sin(yaw), points: number[] = []
    for (const dy of [-h / 2, h / 2]) for (const [dx, dz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as const)
      points.push(x + dx * c + dz * s, y + dy, z - dx * s + dz * c)
    add(points, [4, 7, 6, 4, 6, 5, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0], color)
  }
  // A beam between two points.
  function rod(a: readonly [number, number, number], b: readonly [number, number, number], thick: number, color: string) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, l = Math.hypot(...d) || 1, [ux, uy, uz] = [d[0] / l, d[1] / l, d[2] / l]
    // Two directions square to it.
    const flat = Math.hypot(ux, uz), [px, pz] = flat > .01 ? [-uz / flat, ux / flat] : [1, 0], qx = uy * pz, qy = uz * px - ux * pz, qz = -uy * px
    const points: number[] = [], r = thick / 2
    for (const end of [a, b]) for (const [s, t] of [[-r, -r], [r, -r], [r, r], [-r, r]] as const) points.push(end[0] + px * s + qx * t, end[1] + qy * t, end[2] + pz * s + qz * t)
    add(points, [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0], color)
  }
  // Roof with its ridge along the local x axis.
  function gable(x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, color: string) {
    const c = Math.cos(yaw), s = Math.sin(yaw), points: number[] = []
    for (const [dx, dy, dz] of [[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], [-w / 2, h, 0], [w / 2, h, 0]] as const)
      points.push(x + dx * c + dz * s, y + dy, z - dx * s + dz * c)
    add(points, [3, 2, 5, 3, 5, 4, 1, 0, 4, 1, 4, 5, 0, 3, 4, 2, 1, 5], color)
  }
  function geometry() {
    const whole = new BufferGeometry()
    whole.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
    whole.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
    whole.setIndex(index)
    return whole
  }
  return { add, cone, crown, box, rod, gable, geometry }
}
export type Sketch = ReturnType<typeof sketch>
