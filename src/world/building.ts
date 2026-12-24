import { resting, type Brush } from './palette'

const cream = '#fff0ce', iron = '#4a5256', wood = '#6e5039', glass = '#31505a'

export type Style = {
  wall: string, trim: string, floors: 1 | 2 | 3, finish: 'brick' | 'board' | 'stucco',
  awning?: string, front?: boolean,
}

// A shop with flats above. Its front looks along the local x axis.
export function building(brush: Brush, x: number, z: number, yaw: number, style: Style, bakery = false) {
  const { wall, trim, floors, finish } = style
  const draw = brush(x, z, yaw)
  const outside = (u: number, v: number) => resting(brush, x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw), yaw)
  const top = 3.3 + (floors - 1) * 2.55 + .5
  // The plinth reaches down into the slope while the floors stay level.
  draw('box', '#77706a', 0, -.45, 0, 6.14, 1.5, 7.12)
  draw(finish === 'brick' ? 'brick' : 'box', wall, 0, top / 2, 0, 6, top, 7)
  // Surface relief: brick courses, clapboard shadows or vertical battens.
  if (finish === 'board') {
    for (let j = -14; j <= 14; j++) {
      draw('box', trim === wall ? wood : wall, 3.015, top / 2, j * .24, .03, top, .05)
      for (const side of [-1, 1])
        if (Math.abs(j) <= 12) draw('box', wall, j * .24, top / 2, side * 3.515, .05, top, .03)
    }
  }
  // Painted timber gables with standing seams and deep eaves.
  if (finish !== 'brick' || bakery) {
    const rise = style.front ? 2.32 : 1.64
    const angle = Math.atan2(rise, 3.5)
    const sheet = Math.hypot(rise, 3.5) * 1.12
    const roof = bakery || finish === 'board' ? '#a43e36' : '#245269'
    draw('gable', wall, 0, top, 0, 6, rise, 7)
    draw('box', trim, 0, top, 0, 6.26, .18, 7.24)
    for (const side of [-1, 1]) {
      draw('box', roof, 0, top + .44 * rise, side * 1.96, 6.82, .16, sheet, 0, side * angle)
      for (let rib = -6; rib <= 6; rib++)
        draw('box', roof, rib * .52, top + .44 * rise + .09, side * 1.96, .047, .06, sheet, 0, side * angle)
      for (const edge of [-1, 1])
        draw('box', trim, edge * 3.43, top + .44 * rise, side * 1.96, .14, .25, sheet, 0, side * angle)
    }
    draw('box', roof, 0, top + rise + .08, 0, 6.98, .17, .27)
    draw('box', trim, 3.06, top + rise * .41, 0, .12, .78, .78, 0, Math.PI / 4)
    draw('pane', glass, 3.14, top + rise * .41, 0, .06, .55, .55, 0, Math.PI / 4)
    draw('brick', '#a85b45', -1.47, top + rise * .68, 1.71, .63, rise * 1.47, .57)
    draw('box', iron, -1.47, top + rise * 1.42, 1.71, .76, .15, .72)
  } else {
    draw('box', trim, 0, top + .02, 0, 6.34, .16, 7.34)
    draw('box', wall, 0, top + .28, 0, 6.12, .4, 7.12)
    draw('box', trim, 0, top + .53, 0, 6.26, .12, 7.26)
    draw('box', '#55565a', 0, top + .6, 0, 5.7, .06, 6.7)
    for (let j = -12; j <= 12; j++) draw('box', trim, 3.14, top - .14, j * .28, .14, .14, .13)
  }

  // Upper windows on the front and both sides.
  function sash(pane: ReturnType<Brush>, face: number, along: number, y: number, side = false) {
    const part = (color: string, out: number, u: number, v: number, w: number, h: number) =>
      side ? pane(color === glass ? 'pane' : 'box', color, along + u, y + v, face * (3.5 + out), w, h, .05)
        : pane(color === glass ? 'pane' : 'box', color, 3 + out, y + v, along + u, .05, h, w)
    part(trim, .03, 0, 0, 1.12, 1.54)
    part(glass, .06, 0, 0, .9, 1.32)
    part(iron, .09, 0, .67, .96, .06)
    part(trim, .09, 0, 0, .94, .07)
    part(trim, .09, 0, 0, .06, 1.34)
    part(trim, .11, 0, -.84, 1.3, .13)
    part(trim, .11, 0, .84, 1.24, .17)
    if (!side && finish !== 'brick') {
      for (const edge of [-1, 1]) {
        part(iron, .095, edge * .77, 0, .36, 1.46)
        for (let j = -3; j <= 3; j++) part('#39746e', .13, edge * .77, j * .18, .33, .145)
      }
    }
  }
  for (let floor = 1; floor < floors; floor++) {
    const y = 4.75 + (floor - 1) * 2.55
    for (const along of [-2.15, 0, 2.15]) sash(draw, 1, along, y)
    for (const side of [-1, 1]) for (const along of [-1.4, 1.4]) sash(draw, side, along, y, true)
  }
  for (const side of [-1, 1]) for (const along of [-1.4, 1.4]) sash(draw, side, along, 1.75, true)

  // Plain back windows and a service door.
  for (let floor = 0; floor < floors; floor++)
    for (const along of floor ? [-2.15, 0, 2.15] : [-2.15, 2.15]) {
      const y = floor ? 4.75 + (floor - 1) * 2.55 : 1.75
      draw('box', trim, -3.04, y, along, .06, 1.4, 1.05)
      draw('pane', glass, -3.07, y, along, .05, 1.2, .85)
      draw('box', trim, -3.1, y, along, .04, .07, .9)
    }
  draw('box', wood, -3.05, 1.05, 0, .08, 2.1, 1.1)

  // Shopfront: timber frame, display glass, recessed door and signboard.
  draw('box', trim, 3.03, 1.45, 0, .08, 2.9, 6.6)
  draw('box', iron, 3.06, 1.42, 0, .08, 2.7, 6.3)
  for (const side of [-1, 1]) {
    const centre = side * 1.98
    // Plain dark glass at the bakery: nobody turns the light on before the oven.
    draw(bakery ? 'box' : 'pane', bakery ? '#1b3036' : '#203940', 3.11, 1.58, centre, .04, 2.02, 2.14)
    // Timber display alcove with pendant lights and stocked shelves.
    for (const edge of [-1, 1])
      draw('box', trim, 3.21, 1.56, centre + edge * 1.1, .26, 2.18, .09)
    draw('pole', iron, 3.23, 2.38, centre, .012, .36, .012)
    draw('cone', '#b18a58', 3.23, 2.18, centre, .16, .16, .16)
    draw('bud', '#ffe1a2', 3.23, 2.1, centre, .085, .08, .085)
    for (let row = 0; row < 2; row++) {
      const level = .72 + row * .42
      draw('box', wood, 3.21, level, centre, .17, .045, 2.05)
      for (let j = -4; j <= 4; j++) {
        const offset = centre + j * .207
        const size = .15 + .11 * Math.abs(Math.sin(j * 23 + row + z))
        const color = ['#a85838', '#b89654', '#657568', '#d8ccab'][Math.abs(j + row) % 4]!
        // The bakery has nothing to sell until somebody brings flour: see changes.ts.
        if (bakery) continue
        if (finish === 'brick') draw('box', color, 3.21, level + size / 2, offset, .11, size, .16)
        else {
          draw('pole', color, 3.21, level + size / 2, offset, .065, size, .065)
          draw('pole', cream, 3.21, level + size, offset, .034, .065, .034)
        }
      }
    }
    draw('box', trim, 3.31, 1.58, centre, .05, 2.06, .06)
    draw('box', trim, 3.31, 2.32, centre, .05, .06, 2.14)
    draw('box', wall, 3.15, .3, side * 1.98, .12, .6, 2.3)
    draw('box', trim, 3.18, .62, side * 1.98, .2, .09, 2.34)
  }
  draw('box', wood, 3.12, 1.25, 0, .07, 2.5, 1.24)
  draw(bakery ? 'box' : 'pane', bakery ? '#1b3036' : glass, 3.17, 1.62, 0, .04, 1.4, .86)
  draw('leaf', '#e0b25a', 3.22, 1.1, .42, .06, .06, .06)
  draw('box', trim, 3.12, 3.18, 0, .16, .64, 6.5)
  for (const side of [-1, 1]) {
    draw('box', iron, 3.22, 3.18, side * 2.73, .04, .035, .68)
    draw('box', wood, 3.15, 1.52, side * 3.26, .24, 3.06, .22)
    draw('box', trim, 3.15, 2.83, side * 3.26, .34, .16, .34)
    draw('box', iron, 3.15, .23, side * 3.26, .34, .46, .34)
  }

  if (style.awning) {
    for (let i = -7; i <= 7; i++) {
      const stripe = i % 2 ? cream : style.awning
      draw('box', stripe, 3.72, 2.64, i * .45, 1.3, .08, .45, 0, 0, -.38)
      draw('box', stripe, 4.33, 2.33, i * .45, .05, .25, .45)
    }
  }
  if (bakery) {
    for (const side of [-1, 1]) draw('box', wood, 3.3, .72, side * 2, .34, .12, 1.9)
    draw('box', iron, 3.55, 3.9, 3.1, 1.1, .08, .08)
    draw('pole', cream, 3.9, 3.42, 3.1, .52, .12, .52, 0, Math.PI / 2)
    draw('leaf', '#d8933f', 3.9, 3.42, 3.19, .4, .23, .07)
    draw('leaf', '#d8933f', 3.9, 3.42, 3.01, .4, .23, .07)
  } else if (style.awning) {
    // Bench under the window, on the pavement and not on the wall.
    const seat = outside(3.5, -2)
    seat('box', '#a9743f', 0, .45, 0, .44, .09, 1.8)
    seat('box', '#a9743f', -.21, .86, 0, .07, .36, 1.8)
    for (const side of [-.75, .75]) { seat('box', iron, -.05, .2, side, .42, .5, .08); seat('box', iron, -.2, .66, side, .05, .6, .06) }
  } else {
    // Sandwich board beside the door.
    const board = outside(3.6, 1.1)
    for (const tilt of [-.22, .22]) board('box', wood, tilt * .5, .44, 0, .06, .94, .62, 0, 0, tilt)
    board('box', '#2e3b3a', .16, .48, 0, .03, .6, .46, 0, 0, .22)
  }
}
