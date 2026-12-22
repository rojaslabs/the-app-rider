import type { Brush } from './palette'

const cream = '#fff2cf', pine = '#246260', coral = '#ed6047', wood = '#945735'

export function village(brush: Brush) {
  function house(x: number, z: number, yaw: number, wall: string, roof: string, bakery = false) {
    const draw = brush(x, z, yaw)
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
      for (const side of [false, true]) {
        const pane = side ? brush(x, z, yaw + sign * Math.PI / 2) : draw
        const front = side ? 3.52 : 3.02
        const center = sign * (side ? 1.5 : 2)
        pane('box', cream, front, 1.8, center, .13, 1.7, 1.59)
        pane('box', '#427079', front + .08, 1.8, center, .07, 1.44, 1.36)
        pane('box', cream, front + .13, 1.8, center, .05, 1.45, .075)
        pane('box', cream, front + .13, 2, center, .05, .075, 1.4)
        pane('box', wood, front + .16, .99, center, .4, .22, 1.7)
        for (let j = -2; j <= 2; j++)
          pane('leaf', j % 2 ? coral : '#ffbb40', front + .21, 1.18, center + j * .29, .16, .16, .18)
      }
    }
    draw('box', cream, 3.06, 1.3, 0, .18, 2.6, 1.56)
    draw('box', pine, 3.17, 1.21, 0, .12, 2.42, 1.28)
    draw('leaf', '#ffc35c', 3.26, 1.1, .42, .09, .09, .09)
    draw('pole', cream, 3.08, 4.38, 0, .51, .15, .51, 0, 0, Math.PI / 2)
    draw('pole', pine, 3.18, 4.38, 0, .39, .15, .39, 0, 0, Math.PI / 2)
    if (bakery) {
      for (let i = -6; i <= 6; i++) {
        const stripe = i % 2 ? cream : coral
        draw('box', stripe, 3.84, 3.13, i * .5, 1.94, .13, .5, 0, 0, -.35)
        draw('box', stripe, 4.74, 2.67, i * .5, .12, .33, .5)
      }
      draw('box', wood, 4, 3.95, 3.2, 2.3, .12, .12)
      draw('pole', pine, 4.51, 3.38, 3.2, .74, .18, .74, 0, Math.PI / 2)
      draw('leaf', '#ffb54b', 4.51, 3.38, 3.33, .59, .32, .11)
      for (const j of [-1, 0, 1])
        draw('box', cream, 4.51 + j * .21, 3.51, 3.44, .07, .23, .06, 0, 0, -.42)
    }
  }
  house(-10, 6, 0, '#ffd488', coral, true)
  house(-11, 21, 0, '#a8dccc', pine)
  house(-12, -10, 0, cream, '#bc5841')
  house(12, 19, Math.PI, '#ffc2a2', '#376773')
  house(13, 30, Math.PI, cream, coral)
  house(35, 12, Math.PI, '#ffe09d', pine)
  house(55, -6, Math.PI, cream, coral)
  house(55, 25, Math.PI, '#abd7cb', pine)
  house(27, 51, Math.PI / 2, cream, coral)
  house(6, 52, Math.PI / 2, '#ffcc94', pine)

  const draw = brush()
  for (const [x, z] of [[-6, 14], [6, 26], [-6, -3], [6, -16], [16, -30],
    [30, -30], [38, -10], [38, 22], [24, 34], [-6, 33]] as const) {
    draw('pole', pine, x, 1.65, z, .09, 3.3, .09)
    draw('pole', pine, x, .3, z, .19, .6, .19)
    draw('pole', cream, x, 3.46, z, .26, .55, .26)
    draw('cone', pine, x, 3.91, z, .42, .4, .42)
    draw('leaf', '#ffaa54', x, 4.12, z, .09, .13, .09)
  }
}
