import type { Sketch } from '../core/shapes/sketch'
import type { Tree } from './outland'
import { groundHeight } from './relief'

export { sketch, type Sketch } from '../core/shapes/sketch'

export const needles = ['#1e585c', '#286c66', '#2f6f58'], leaves = ['#6b9a48', '#7fa64a', '#5f8c41'], autumn = ['#d9762a', '#e39a34', '#c25331']
// The same tree somebody would find up close, in a few triangles.
export function sketchTree(draw: Sketch, { x, z, h, kind }: Tree) {
  const y = groundHeight({ x, z }), pick = Math.floor(h * 7) % 3, turn = h * 9
  if (kind === 'pine') {
    draw.box(x, y + h * .12, z, h * .03, h * .3, h * .03, turn, '#634338')
    for (const [at, r, tall] of [[.16, .19, .42], [.4, .145, .36], [.64, .095, .36]] as const) draw.cone(x, y + h * at, z, h * r, h * tall, turn + at * 9, needles[pick]!)
  } else if (kind === 'giant') {
    draw.box(x, y + h * .28, z, h * .055, h * .58, h * .055, turn, '#4a3228')
    draw.crown(x, y + h * .46, z, h * .34, h * .42, turn, '#1d4f46')
    draw.crown(x, y + h * .7, z, h * .26, h * .36, turn + 2, '#2c6d52')
  } else if (kind === 'aspen') {
    draw.box(x, y + h * .2, z, h * .035, h * .45, h * .035, turn, '#734536')
    draw.crown(x, y + h * .32, z, h * .3, h * .72, turn, (Math.floor(h * 31) % 5 < 2 ? autumn : leaves)[pick]!)
  } else if (h > 1.2) draw.crown(x, y - .1, z, h * .55, h * .75, turn, leaves[pick]!)
}
