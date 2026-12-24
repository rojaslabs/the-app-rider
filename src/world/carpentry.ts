import type { Brush } from './palette'

// Parts shared by the simpler buildings.
export type Draw = ReturnType<Brush>
const cream = '#f6ead0', stone = '#8f897f', glass = '#31505a'

// Plain gabled building; the ridge runs along x.
export function gabled(draw: Draw, w: number, h: number, d: number, wall: string, roof: string, trim: string, rise = d * .36) {
  draw('box', stone, 0, -.55, 0, w + .16, 1.5, d + .16)
  draw('box', wall, 0, h / 2, 0, w, h, d)
  draw('gable', wall, 0, h, 0, w, rise, d)
  const angle = Math.atan2(rise, d / 2), sheet = Math.hypot(rise, d / 2) * 1.14
  for (const side of [-1, 1]) {
    draw('box', roof, 0, h + rise * .44, side * d * .28, w + .7, .15, sheet, 0, side * angle)
    for (let i = -Math.floor(w / 1.1); i <= w / 1.1; i++)
      draw('box', roof, i * .55, h + rise * .44 + .09, side * d * .28, .05, .06, sheet, 0, side * angle)
    for (const end of [-1, 1]) draw('box', trim, end * w / 2, h / 2, side * d / 2, .2, h, .2)
  }
}

export function pane(draw: Draw, x: number, y: number, z: number, w: number, h: number, faceX: boolean) {
  const s = Math.sign(faceX ? x : z)
  if (faceX) {
    draw('box', cream, x, y, z, .07, h + .2, w + .2)
    draw('pane', glass, x + s * .04, y, z, .05, h, w)
    draw('box', cream, x + s * .07, y, z, .03, .06, w)
  } else {
    draw('box', cream, x, y, z, w + .2, h + .2, .07)
    draw('pane', glass, x, y, z + s * .04, w, h, .05)
    draw('box', cream, x, y, z + s * .07, w, .06, .03)
  }
}
