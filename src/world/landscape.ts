import type { Brush } from './palette'
import { fences, rocks, trees } from './layout'
import { height } from './relief'

export function landscape(brush: Brush) {
  const draw = brush(0, 0, 0, true, 0)
  // Weathered decking, brass cleats, guard ropes and mooring piles.
  for (let i = 0; i < 31; i++)
    draw('box', i % 3 ? '#9b7155' : '#ac8360', 24, .025, -29.5 - i * .49, 4.7, .22, .46)
  for (const x of [21.8, 26.2]) {
    for (const z of [-30, -34, -39, -44]) {
      draw('pole', '#654537', x, .1, z, .17, 1.9, .17)
      for (const y of [.79, .87, .95])
        draw('pole', '#d0b28a', x, y, z, .19, .068, .19)
    }
    for (const z of [-32, -36.5, -41.5]) {
      for (const sign of [-1, 1]) {
        const half = z === -32 ? 2 : 2.5
        draw('box', '#cfad79', x, .67, z + sign * half / 2, .055, .055, half + .03, 0, -sign * .13)
      }
    }
  }
  for (const [x, z] of [[-6, -51], [34, -60], [16, -75]] as const) {
    draw('leaf', '#955445', x, -.17, z, 2.3, .59, .95)
    draw('leaf', '#efe5cd', x, .09, z, 2.21, .36, .93)
    draw('pole', '#825842', x, 2, z, .055, 5, .055)
    draw('cone', '#fff5db', x + .55, 2.57, z, 1.15, 3.64, .08, 0, 0, .29)
    draw('cone', '#dfd6bc', x - .5, 2, z, .87, 2.8, .06, 0, 0, -.34)
    draw('box', '#d56846', x + .33, 4.36, z, .65, .21, .05)
  }

  for (const [x, z, h] of trees) {
    const tree = brush(x, z, x + z)
    const fir = h >= 8
    const radius = h * .04
    tree('pole', '#654534', 0, h * .32, 0, radius, h * .7, radius)
    tree('cone', '#513b2b', 0, h * .15, 0, radius * 1.55, h * .4, radius * 1.55)
    if (fir) {
      for (let j = 0; j < 5; j++) {
        const width = h * (.24 - .031 * j)
        const y = h * (.39 + .117 * j)
        tree('cone', j < 2 ? '#244e41' : '#37654e', 0, y, 0, width, h * .31, width, j)
        for (let k = 0; k < 4; k++) {
          const angle = k * Math.PI / 2 + j
          tree('tuft', k % 2 ? '#3b6752' : '#2d5545',
            Math.sin(angle) * width * .58, y - h * .04, Math.cos(angle) * width * .58,
            width * .56, h * .22, width * .7, angle, -.32)
        }
      }
    } else {
      const autumn = x === -9 || x === 34 || z === 25
      for (let j = 0; j < 7; j++) {
        const angle = j * 2.4, size = h * (.205 + .017 * (j % 3))
        const y = h * (.56 + j * .043)
        const dx = Math.sin(angle), dz = Math.cos(angle)
        tree('pole', '#6d4c31', dx * h * .09, y - h * .175, dz * h * .09,
          .083, h * .39, .083, angle, .58)
        tree('leaf', autumn ? '#987336' : '#496937', dx * size, y, dz * size, size, size * .92, size, angle)
        tree('leaf', autumn ? '#bd9148' : j % 2 ? '#78944d' : '#628547',
          dx * size, y + size * .43, dz * size, size * .94, size * .86, size * .96, angle, .36)
      }
    }
  }

  // A second tree line softens the edge of the fenced pasture.
  for (const [x, z, yaw] of [[-43, -20, 0], [87, -26, 0], [-36, 83, Math.PI / 2]] as const) {
    for (let i = 0; i < 30; i++) {
      const along = i * 4.5, across = 6 * Math.sin(2.1 * i)
      const stand = brush(x + (yaw ? along : across), z + (yaw ? across : along), 0, false)
      const h = 11 + 4 * Math.cos(i * 1.3)
      stand('cone', '#3c6350', 0, h * .44, 0, 4, h, 4)
      stand('cone', '#547359', 0, h * .78, 0, 2.8, h * .72, 2.8)
    }
  }

  for (const [x, z, yaw, count] of fences) {
    const outer = count > 50
    const length = outer ? 2.5 : 2
    const timber = outer ? '#826344' : '#c5ab83'
    for (let i = 0; i < count; i += length) {
      const px = x + (yaw ? -i : 0), pz = z + (yaw ? 0 : i)
      const post = brush(px, pz, yaw)
      post('box', timber, 0, .49, 0, .14, 1.18, .14)
      post('box', '#6e5945', 0, 1.08, 0, .17, .065, .17)
      const run = Math.min(length, count - i - 1)
      if (run <= 0) break
      const rise = height({ x: px + (yaw ? -run : 0), z: pz + (yaw ? 0 : run) }) - height({ x: px, z: pz })
      for (const y of [.39, .83])
        post('box', timber, .06, y + rise / 2, run / 2, .08, .125, Math.hypot(run, rise), 0, -Math.atan2(rise, run))
      if (!outer) {
        for (let j = 0; j < 4; j++) {
          const pos = (j + .45) * run / 4
          const y = pos * rise / run
          post('leaf', j % 2 ? '#507037' : '#608441', .24, .23 + y, pos, .4, .39, .44, j)
          for (let k = -1; k <= 1; k++)
            post('bud', j % 2 ? '#eb9462' : k ? '#f6e3bd' : '#d5a440',
              .43, y + .55 + .08 * Math.sin(k + i), pos + k * .12, .075, .08, .079, k)
        }
      }
    }
  }
  for (const [x, z, r] of rocks)
    brush(x, z)('leaf', '#766e60', 0, .23 * r, 0, r, .7 * r, .89 * r, x, .28)

  // Hand-placed drifts of grasses, reeds and meadow flowers.
  for (const [x, z, width, depth] of [[-6, 20, .4, 7], [6, 19, .42, 6], [7, 11, 1.4, 1],
    [9, 4, 2.5, 1.4], [-6, 9, .5, 2], [-6, -10, .57, 10], [6, -14, .49, 4],
    [24, 17, 5, 2], [21, 1, 5, 4], [33, -9, 4, 5], [31, 25, 5, 5],
    [-17, 19, 3, 7], [-19, -12, 4, 7], [56, 8, 5, 4], [57, 32, 4, 5],
    [21, 54, 4, 6], [-3, -31, 14, 1], [14, -31, 6, 1], [42, -31, 13, 1]] as const) {
    for (let i = 0; i < 65; i++) {
      const angle = i * 2.4, spread = Math.sqrt(i / 65)
      const tuft = brush(x + width * spread * Math.sin(angle), z + depth * spread * Math.cos(angle), angle, false)
      const h = (z === -31 ? .65 : .15) + .15 * Math.cos(i)
      for (const j of [-1, 0, 1])
        tuft('tuft', j ? '#8c994a' : '#667f39', j * .058, h * .42, 0, .045, h + .09, .054, i, 0, j * -.38)
      if (i % 5 === 0) tuft('bud', z === -31 ? '#966c3e' : i % 2 ? '#faf1c4' : '#ecbc47',
        0, h, 0, .05, z === -31 ? .17 : .055, .05)
    }
  }
}
