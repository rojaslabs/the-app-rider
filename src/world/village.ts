import { homes, lamps } from './layout'
import type { Brush } from './palette'

const cream = '#f2deb7', pine = '#246260', coral = '#c7553e', wood = '#754d34'

export function village(brush: Brush) {
  function house(x: number, z: number, yaw: number, wall: string, roof: string, bakery = false) {
    const draw = brush(x, z, yaw)
    const timber = x === -11 || z === 30 || x === 35
    // Plinth extends down into the slope. The timber frame stays level.
    draw('box', '#756958', 0, -.12, 0, 6.17, 1.84, 7.15)
    for (let row = 0; row < 15; row++) {
      const y = .63 + row * .21
      const board = row % 4 || !timber ? wall : '#b59670'
      draw('box', board, 3, y, 0, .07, .202, 6.94, 0, 0, .08)
      for (const side of [-1, 1])
        draw('box', board, 0, y, side * 3.5, 6, .202, .07, 0, -.08 * side)
    }
    draw('box', wood, 0, 3.58, 0, 6.54, .18, 7.33)
    draw('box', '#483f35', -1.6, 6.79, 1.7, .7, .18, .68)
    for (const sign of [-1, 1]) {
      for (let i = -8; i <= 8; i++)
        draw('box', roof, i * .416, 4.85, sign * 2.04, .047, .063, 4.79, 0, sign * .56)
      draw('box', '#53473b', 0, 3.39, sign * 4.08, 7.28, .13, .14)
      draw('pole', '#594f43', 2.83, 1.56, sign * 3.69, .062, 3.91, .062)
      draw('box', wood, 2.83, 3.32, sign * 3.82, .18, .17, .6)
      if (timber) {
        draw('box', '#634f40', .57, 4.94, sign * 2.06, 1.76, .16, 1.52, 0, sign * .56)
        draw('box', '#54737a', .57, 5.02, sign * 2.12, 1.6, .067, 1.34, 0, sign * .56)
        draw('box', cream, .57, 5.06, sign * 2.15, .06, .05, 1.38, 0, sign * .56)
        draw('box', wood, 3.13, 1.87, sign * 3.24, .14, 3.7, .18)
        draw('box', wood, 3.12, 4.23, sign * 1.09, .12, 1.56, .12)
      }
      for (const edge of [-1, 1]) {
        const center = sign * 2 + edge * .96
        draw('box', timber ? pine : wood, 3.13, 1.87, center, .09, 1.57, .31)
        for (let j = 0; j < 6; j++)
          draw('box', timber ? '#48736d' : '#93674a', 3.19, 1.29 + j * .22, center, .055, .085, .27)
      }
    }
    draw('box', wood, 3.32, -.22, 0, .78, 1.18, 1.88)
    draw('box', cream, 3.24, 1.77, 0, .08, .93, .89)
    draw('box', '#476465', 3.29, 1.77, 0, .05, .81, .79)
    draw('box', cream, 3.32, 1.77, 0, .05, .81, .05)
    draw('box', cream, 3.32, 1.77, 0, .05, .05, .82)
    if (!bakery) {
      draw('box', roof, 3.48, 2.91, 0, 1.14, .14, 2.34, 0, 0, -.25)
      for (const sign of [-1, 1])
        draw('box', wood, 3.37, 2.6, sign, .095, .79, .095, 0, 0, -.92)
    }
    draw('box', wall, 0, 1.85, 0, 6, 3.7, 7)
    draw('box', wood, 0, .24, 0, 6.1, .48, 7.1)
    draw('gable', wall, 0, 4.43, 0, 4.04, 6, 1.47, Math.PI / 2, -Math.PI / 2)
    draw('box', wall, -1.6, 5.2, 1.7, .86, 2.8, .84)
    draw('box', roof, -1.6, 6.6, 1.7, 1.06, .26, 1.04)
    draw('box', roof, 0, 5.96, 0, 7.25, .26, .32)
    for (const sign of [-1, 1]) {
      draw('box', roof, 0, 4.69, sign * 2, 7.2, .28, 4.83, 0, sign * .56)
      draw('box', cream, 3.62, 4.65, sign * 2, .14, .24, 4.85, 0, sign * .56)
      draw('box', cream, 3.04, 1.85, sign * 3.38, .18, 3.7, .22)
      for (const side of [0, -1, 1]) {
        const pane = side ? brush(x, z, yaw + side * Math.PI / 2) : draw
        const front = side ? 3.55 : 3.05
        const center = sign * (side ? 1.5 : 2)
        pane('box', cream, front, 1.8, center, .13, 1.7, 1.59)
        pane('box', '#427079', front + .08, 1.8, center, .07, 1.44, 1.36)
        pane('box', cream, front + .13, 1.8, center, .05, 1.45, .075)
        pane('box', cream, front + .13, 2, center, .05, .075, 1.4)
        pane('box', wood, front + .16, .99, center, .4, .22, 1.7)
        for (let j = -2; j <= 2; j++)
          pane('bud', j % 2 ? coral : '#ffbb40', front + .21, 1.18, center + j * .29, .16, .16, .18)
      }
    }
    draw('box', cream, 3.06, 1.3, 0, .18, 2.6, 1.56)
    draw('box', pine, 3.17, 1.21, 0, .12, 2.42, 1.28)
    draw('leaf', '#ffc35c', 3.26, 1.1, .42, .09, .09, .09)
    if (timber) {
      draw('box', cream, 3.08, 4.38, 0, .15, 1.25, 1.3)
      draw('box', pine, 3.17, 4.38, 0, .09, 1.04, 1.12)
      draw('box', cream, 3.23, 4.38, 0, .06, 1.12, .07)
      draw('box', cream, 3.23, 4.38, 0, .06, .07, 1.16)
    } else {
      draw('pole', cream, 3.08, 4.38, 0, .51, .15, .51, 0, 0, Math.PI / 2)
      draw('pole', pine, 3.18, 4.38, 0, .39, .15, .39, 0, 0, Math.PI / 2)
    }
    if (bakery) {
      // Bakery display trays, loaves and a scalloped canvas valance.
      for (const sign of [-1, 1]) {
        draw('box', wood, 3.51, .18, sign * 2, .68, 1.65, 1.87)
        draw('box', '#b6854c', 3.53, 1.04, sign * 2, .8, .12, 1.95)
        for (let j = -2; j <= 2; j++)
          draw('leaf', j % 2 ? '#df9c44' : '#f1bb65', 3.64, 1.21, sign * 2 + j * .34, .32, .15, .16, .21)
        draw('box', wood, 4.02, 2.67, sign * 2.95, 1.7, .09, .09)
      }
      for (let i = -6; i <= 6; i++) {
        const stripe = i % 2 ? cream : coral
        draw('box', stripe, 3.84, 3.13, i * .5, 1.94, .13, .5, 0, 0, -.35)
        draw('leaf', stripe, 4.74, 2.54, i * .5, .067, .17, .28)
        draw('box', stripe, 4.74, 2.67, i * .5, .12, .33, .5)
      }
      draw('box', wood, 4, 3.95, 3.2, 2.3, .12, .12)
      draw('pole', pine, 4.51, 3.38, 3.2, .74, .18, .74, 0, Math.PI / 2)
      draw('leaf', '#ffb54b', 4.51, 3.38, 3.33, .59, .32, .11)
      for (const j of [-1, 0, 1])
        draw('box', cream, 4.51 + j * .21, 3.51, 3.44, .07, .23, .06, 0, 0, -.42)
    }
  }
  for (const [x, z, yaw, wall, roof] of homes)
    house(x, z, yaw, wall, roof, x === -10)

  for (const [x, z] of lamps) {
    const draw = brush(x, z)
    for (const sign of [-1, 1]) {
      draw('box', pine, sign * .19, 3.46, .19, .04, .6, .04)
      draw('box', pine, sign * .19, 3.46, -.19, .04, .6, .04)
    }
    draw('pole', pine, 0, 3.18, 0, .31, .11, .31)
    draw('pole', pine, 0, 1.65, 0, .09, 3.3, .09)
    draw('pole', pine, 0, .3, 0, .19, .6, .19)
    draw('pole', cream, 0, 3.46, 0, .26, .55, .26)
    draw('cone', pine, 0, 3.91, 0, .42, .4, .42)
    draw('leaf', '#ffaa54', 0, 4.12, 0, .09, .13, .09)
  }
}
