import type { Brush } from './palette'
import { segments } from './terrain'

export function landscape(brush: Brush) {
  const ground = brush(0, 0, 0, false)
  const draw = brush()
  ground('box', '#96c773', 15, -.53, 68, 260, 1, 200)
  ground('box', '#30bfbd', 10, -.65, -92, 260, .5, 130)
  for (const { a, b, width, length, surface } of segments) {
    const street = surface === 'street'
    const angle = Math.atan2(b.x - a.x, b.z - a.z)
    const path = brush(a.x, a.z, angle, false)
    for (const trim of [true, false]) {
      const w = width + (trim ? (street ? 1.6 : .45) : 0)
      const y = (street ? 0 : -.014) - (trim ? .006 : 0)
      const color = trim ? '#f9daa1' : street ? '#c69e78' : '#e8ac63'
      path('box', color, 0, y - .05, length / 2, w, .1, length)
      for (const z of [0, length]) path('pole', color, 0, y - .05, z, w / 2, .1, w / 2)
    }
    for (let i = 6; i < length - 5; i += 2) {
      for (const side of [-1, 1]) {
        if (street) path('box', '#ffe4b5', side * 4.61, .003, i, .13, .005, 1.86)
        path('leaf', street ? '#dcb48a' : '#f8ce84', side * (1.4 + .45 * Math.sin(i)), street ? 0 : -.014, i, .12, .008, .22)
      }
    }
  }

  // Plank jetty and mooring piles.
  for (let i = 0; i < 30; i++)
    draw('box', i % 3 ? '#c38552' : '#dfaa70', 24, -.06, -30 - i * .49, 4.7, .28, .46)
  for (const x of [21.8, 26.2]) for (const z of [-30, -34, -39, -44]) {
    draw('pole', '#77452d', x, .1, z, .21, 1.9, .21)
    draw('pole', '#ffdfaa', x, .8, z, .23, .21, .23)
  }
  for (const [x, z] of [[-6, -51], [34, -60], [16, -75]] as const) {
    draw('leaf', '#ed6754', x, -.17, z, 2.3, .59, .95)
    draw('pole', '#825842', x, 2, z, .065, 5, .065)
    draw('cone', '#fff5cc', x + .55, 2.57, z, 1.15, 3.64, .1, 0, 0, .29)
  }
  for (let i = 0; i < 180; i++)
    ground('box', i % 4 ? '#7ce6da' : '#fffad6', (i * 37 % 113) - 35, -.391, -34 - i * 13 % 41, .7 + i % 4, .01, .12)
  for (let i = 0; i < 18; i++) {
    const angle = i * Math.PI / 9
    const x = 20 + 117 * Math.cos(angle), z = 118 * Math.sin(angle)
    const h = 16 + i * 7 % 13
    ground('cone', '#7799bb', x, h / 2 - 2, z, 42, h, 35)
    ground('cone', '#fff9eb', x, h * .9 - 2, z, 8.46, h * .2, 7.05)
    ground('leaf', i % 2 ? '#458984' : '#5caca0', x * .83, -3, z * .83, 33, 11 + i % 4, 27)
  }
  function tree(x: number, z: number, h: number, fir: boolean) {
    draw('pole', '#875135', x, h * .28, z, .22, h * .56, .22)
    if (fir) {
      draw('cone', '#21695b', x, h * .55, z, h * .29, h * .73, h * .29)
      draw('cone', '#419861', x, h * .79, z, h * .22, h * .64, h * .22)
    } else {
      draw('leaf', '#499750', x, h * .63, z, 2.1, h * .32, 2.15)
      draw('leaf', '#8cc64a', x + .6, h * .78, z, 1.7, h * .3, 1.64)
      draw('leaf', '#69b855', x - .8, h * .64, z + 1.1, 1.6, 1.7, 1.52)
    }
  }
  for (const [x, z, h] of [[-9, 15, 6], [9, 11, 7], [-10, 28, 8], [9, 25, 5], [-9, -1, 5],
    [-10, -18, 8], [9, -17, 6], [16, -5, 5], [28, -13, 8], [36, -15, 6],
    [34, 3, 5], [34, 21, 7], [21, 26, 8], [16, 9, 7], [24, 11, 6], [54, -19, 8]] as const)
    tree(x, z, h, h === 8)
  for (let i = 0; i < 22; i++) {
    tree(-19 - i % 4, i * 4 - 28, 6 + i % 6, true)
    tree(63 + i % 5, i * 4 - 28, 7 + i % 7, true)
    tree(i * 4 - 18, 60 + i % 3, 8 + i % 5, true)
  }
  for (const [x, z, yaw, count] of [[-6.8, 12, 0, 16], [7, 14, 0, 14], [-7, -21, 0, 15],
    [7, -17, 0, 6], [12, -30.8, -Math.PI / 2, 14], [48, -30.8, -Math.PI / 2, 17],
    [38, 0, 0, 27], [52, 4, 0, 12], [31, 33, -Math.PI / 2, 19]] as const) {
    const border = brush(x, z, yaw)
    for (let i = 0; i < count; i++) {
      if (i % 2 === 0) border('box', '#fff1cd', 0, .55, i, .15, 1.1, .15)
      border('box', '#fff1cd', 0, .72, i, .1, .19, 1)
      border('leaf', '#589d43', .36, .29, i, .59, .48, .72)
      for (let j = -1; j <= 1; j++)
        border('leaf', j === 0 ? '#ff7660' : i % 2 ? '#ffce39' : '#fff7cd',
          .64, .68 + j * .09, i + j * .24, .13, .15, .14)
    }
  }
}
