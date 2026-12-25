import type { Sketch } from './sketch'

type Spot = readonly [number, number, number]
const iron = '#2f5a5f', brass = '#c9a24a', glass = '#ffdc94'
// A long harbour lantern: a pole with a lamp of six panes on top. Its iron and its panes go apart, since
// only the panes light up. It stands on `base` along `axis`, which is one metre long.
export function lantern(frame: Sketch, panes: Sketch, [x, y, z]: Spot, axis: Spot, tall: number, size = 1) {
  const [ax, ay, az] = axis, flat = Math.hypot(ax, ay), side = [ay / flat, -ax / flat, 0] as const
  const ahead = [ay * side[2] - az * side[1], az * side[0] - ax * side[2], ax * side[1] - ay * side[0]] as const, n = 6
  // Rings from the ground up: [height, radius].
  function turned(draw: Sketch, rings: readonly (readonly [number, number])[], color: string) {
    const points: number[] = [], faces: number[] = []
    for (const [up, r] of rings) for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, u = r * Math.sin(a), v = r * Math.cos(a)
      points.push(x + ax * up + side[0] * u + ahead[0] * v, y + ay * up + side[1] * u + ahead[1] * v, z + az * up + side[2] * u + ahead[2] * v)
    }
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = k * n
      faces.push(p + i, p + j, p + n + i, p + j, p + n + j, p + n + i)
    }
    draw.add(points, faces, color)
  }
  const s = size, foot = tall - .46 * s
  turned(frame, [[0, .018 * s], [foot, .018 * s]], iron)
  turned(frame, [[foot - .1 * s, .018 * s], [foot - .02 * s, .036 * s], [foot, .1 * s], [foot + .035 * s, .1 * s], [foot + .036 * s, 0]], iron)
  turned(panes, [[foot + .035 * s, .066 * s], [foot + .28 * s, .086 * s]], glass)
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, at = (up: number, r: number): Spot => {
      const u = r * Math.sin(a), v = r * Math.cos(a)
      return [x + ax * up + side[0] * u + ahead[0] * v, y + ay * up + side[1] * u + ahead[1] * v, z + az * up + side[2] * u + ahead[2] * v]
    }
    frame.rod(at(foot + .03 * s, .072 * s), at(foot + .285 * s, .094 * s), .013 * s, iron)
  }
  turned(frame, [[foot + .279 * s, 0], [foot + .28 * s, .125 * s], [foot + .3 * s, .125 * s], [foot + .37 * s, .055 * s], [foot + .4 * s, .05 * s], [foot + .43 * s, .02 * s]], iron)
  turned(frame, [[foot + .42 * s, 0], [foot + .44 * s, .024 * s], [foot + .46 * s, 0]], brass)
}
