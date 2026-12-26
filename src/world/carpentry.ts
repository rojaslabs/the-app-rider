import type { Brush } from './palette'

// Parts shared by the simpler buildings.
export type Draw = ReturnType<Brush>
const cream = '#f6ead0', stone = '#8f897f', glass = '#31505a'

// Centre and pitch of each sheet, including the overhang beyond the walls.
export function roofSheet(w: number, h: number, d: number, rise: number) {
  return { width: w + .7, length: Math.hypot(rise, d / 2) * 1.14,
    y: h + rise * .44, z: d * .28, pitch: Math.atan2(rise, d / 2) }
}

// Plain gabled building; the ridge runs along x.
export function gabled(draw: Draw, w: number, h: number, d: number, wall: string, roof: string, trim: string, rise = d * .36) {
  draw('box', stone, 0, -.55, 0, w + .16, 1.5, d + .16)
  draw('box', wall, 0, h / 2, 0, w, h, d)
  draw('gable', wall, 0, h, 0, w, rise, d)
  const panel = roofSheet(w, h, d, rise)
  for (const side of [-1, 1]) {
    draw('box', roof, 0, panel.y, side * panel.z, panel.width, .15, panel.length, 0, side * panel.pitch)
    for (let i = -Math.floor(w / 1.1); i <= w / 1.1; i++)
      draw('box', roof, i * .55, panel.y + .09, side * panel.z, .05, .06, panel.length, 0, side * panel.pitch)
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
