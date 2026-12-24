import { building, type Style } from './building'
import { homes, lamps, poles } from './layout'
import type { Brush } from './palette'
import { height } from './relief'
import { segments } from './terrain'

const iron = '#4a5256'

// One entry per footprint in `homes`, in the same order.
const styles: Style[] = [
  { wall: '#c46a42', trim: '#d9c6a0', floors: 3, finish: 'brick', awning: '#cd4236' },
  { wall: '#217978', trim: '#cfd8c8', floors: 2, finish: 'board', front: true },
  { wall: '#f0b762', trim: '#5d4a3a', floors: 2, finish: 'stucco', awning: '#3f6f73' },
  { wall: '#9a5546', trim: '#e2d3b4', floors: 2, finish: 'brick' },
  { wall: '#f4cc90', trim: '#66757a', floors: 2, finish: 'board', awning: '#cd4236', front: true },
  { wall: '#50a79e', trim: '#e6dcc3', floors: 1, finish: 'board', front: true },
  { wall: '#a47c5b', trim: '#e2d3b4', floors: 2, finish: 'brick', awning: '#4c6b4f' },
  { wall: '#4d6272', trim: '#d9d2bf', floors: 1, finish: 'board', front: true },
  { wall: '#c8b596', trim: '#6d4b3d', floors: 2, finish: 'stucco' },
  { wall: '#8e4a43', trim: '#e2d3b4', floors: 1, finish: 'brick', awning: '#d0a24c' },
  { wall: '#b08d68', trim: '#5d4a3a', floors: 1, finish: 'board', front: true },
  { wall: '#c46a42', trim: '#d9c6a0', floors: 2, finish: 'brick', awning: '#4c6b4f' },
  { wall: '#50a79e', trim: '#e6dcc3', floors: 2, finish: 'stucco', awning: '#cd4236' },
  { wall: '#f0b762', trim: '#5d4a3a', floors: 2, finish: 'board', front: true },
]

export function village(brush: Brush) {
  homes.forEach(([x, z, yaw], i) => building(brush, x, z, yaw, styles[i]!, i === 0))

  for (const [x, z] of lamps) {
    // Swing the arm over the closest street.
    const near = segments.filter(s => s.surface === 'street')
      .map(s => s.offset({ x, z })).sort((a, b) => a.distance - b.distance)[0]!
    const draw = brush(x, z, Math.atan2(near.z, -near.x))
    draw('pole', iron, 0, .3, 0, .19, .6, .19)
    draw('pole', '#79858a', 0, 2.6, 0, .085, 5.2, .085)
    draw('box', '#79858a', .2, 5.35, 0, .6, .09, .09, 0, 0, .75)
    draw('box', '#79858a', .78, 5.6, 0, .8, .09, .09, 0, 0, .12)
    draw('box', iron, 1.36, 5.62, 0, .55, .17, .3)
    draw('glow', '#ffe2a6', 1.38, 5.5, 0, .42, .07, .24)
  }

  for (const run of poles) {
    run.forEach(([x, z], i) => {
      const draw = brush(x, z)
      draw('pole', '#6b4f3a', 0, 3.6, 0, .13, 7.6, .13)
      for (const [y, w] of [[7.1, 1.7], [6.6, 1.3]] as const) {
        draw('box', '#5c4332', 0, y, 0, w, .11, .11)
        for (const side of [-1, 1]) draw('pole', '#c7d4cf', side * w * .44, y + .12, 0, .045, .13, .045)
      }
      const next = run[i + 1]
      if (!next) return
      // Sagging wires to the following pole, in two straight halves.
      const wire = brush(0, 0, 0, false, 0)
      const [nx, nz] = next
      const from = height({ x, z }), to = height({ x: nx, z: nz })
      for (const side of [-.74, .74]) {
        const ends = [[x + side, from + 7.2, z], [(x + nx) / 2 + side, (from + to) / 2 + 6.85, (z + nz) / 2],
          [nx + side, to + 7.2, nz]] as const
        for (let k = 0; k < 2; k++) {
          const [ax, ay, az] = ends[k]!, [bx, by, bz] = ends[k + 1]!
          const flat = Math.hypot(bx - ax, bz - az)
          wire('box', '#343b40', (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2,
            .022, .022, Math.hypot(flat, by - ay), Math.atan2(bx - ax, bz - az), -Math.atan2(by - ay, flat))
        }
      }
    })
  }
}
