import type { boards } from '../../data/signs'
import { resting, type Brush } from '../palette'

// Small furniture shared by the places of the open country.
export const cream = '#f6ead0', iron = '#434b50', timber = '#7a5638', plank = '#a87c50', stone = '#8f897f', glass = '#31505a', tile = '#b5533a'
export const quarter = Math.PI / 2
export type Draw = ReturnType<Brush>
// Lettering on a wall or a board: `up` metres over the ground at `base`.
export type Nameplate = {
  text: keyof typeof boards, base: { x: number, z: number }, x: number, z: number, up: number, yaw: number, w: number, h: number, paint: string
}

// A bench on its own patch of ground, with its back towards -z before turning.
export function bench(brush: Brush, x: number, z: number, yaw = 0) {
  const draw = resting(brush, x, z, yaw)
  draw('box', plank, 0, .46, 0, 1.7, .07, .42)
  draw('box', plank, 0, .84, -.24, 1.7, .3, .06, 0, -.12)
  for (const u of [-.65, .65]) {
    draw('box', iron, u, .2, .02, .08, .54, .4)
    draw('box', iron, u, .66, -.2, .07, .62, .06, 0, -.12)
  }
}
// A picnic table with its two seats.
export function table(brush: Brush, x: number, z: number, yaw = 0) {
  const set = resting(brush, x, z, yaw)
  set('box', plank, 0, .76, 0, 1.9, .08, .8)
  for (const side of [-1, 1]) {
    set('box', plank, 0, .45, side * .72, 1.9, .07, .28)
    set('box', timber, side * .7, .3, 0, .09, .94, 1.5)
  }
}
export function barrel(draw: Draw, x: number, y: number, z: number, lying = false) {
  draw('pole', '#94613a', x, y, z, .36, .95, .36, 0, lying ? quarter : 0)
  for (const at of [-.28, .28]) draw('pole', iron, x, lying ? y : y + at, lying ? z + at : z, .375, .06, .375, 0, lying ? quarter : 0)
}
// A canoe pulled up on the shore, or afloat.
export function canoe(draw: Draw, color: string) {
  draw('box', color, 0, .16, 0, .62, .1, 2.9)
  for (const side of [-1, 1]) {
    draw('box', color, side * .34, .32, 0, .07, .32, 2.9, 0, 0, side * -.2)
    for (const end of [-1, 1]) draw('box', color, side * .17, .36, end * 1.75, .07, .36, .78, side * end * -.46)
    draw('box', timber, side * .38, .49, 0, .06, .05, 2.9)
  }
  for (const at of [-.8, .7]) draw('box', plank, 0, .38, at, .66, .05, .22)
}
// A street lamp. Its light hangs `reach` metres to the front.
export function lamp(draw: Draw, h = 4.4) {
  draw('pole', iron, 0, .25, 0, .14, .6, .14)
  draw('pole', '#5d686c', 0, h / 2, 0, .06, h, .06)
  draw('box', '#5d686c', 0, h, .35, .06, .06, .8)
  draw('glow', '#ffe2a6', 0, h - .16, .7, .26, .3, .26)
  draw('cone', iron, 0, h + .06, .7, .24, .18, .24)
}
// Market stall with a striped roof, open towards +z.
export function stall(draw: Draw, colour: string, goods: readonly string[]) {
  for (const x of [-1.25, 1.25]) for (const z of [-.75, .75]) draw('box', timber, x, 1.1, z, .09, 2.3 + (z < 0 ? .3 : 0), .09)
  for (let i = 0; i < 6; i++) draw('box', i % 2 ? cream : colour, -1.25 + i * .5, 2.38, 0, .5, .06, 2.1, 0, .2)
  draw('box', plank, 0, .8, .3, 2.5, .08, 1)
  draw('box', colour, 0, .4, .76, 2.5, .72, .05)
  for (let i = 0; i < 12; i++) draw('leaf', goods[i % goods.length]!, -1.05 + (i % 6) * .42, .93, i < 6 ? .08 : .5, .16, .13, .16, i)
}
// A row of posts with two rails from one point to another, on their own ground.
export function paling(brush: Brush, a: readonly [number, number], b: readonly [number, number], colour = plank) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2)), yaw = Math.atan2(b[0] - a[0], b[1] - a[1])
  for (let i = 0; i <= n; i++) {
    const draw = brush(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, yaw)
    draw('box', colour, 0, .5, 0, .11, 1.2, .11)
    if (i < n) for (const y of [.45, .85]) draw('box', colour, 0, y, l / n / 2, .05, .1, l / n)
  }
}
