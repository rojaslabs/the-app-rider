import { resting, type Brush } from './palette'
import { aspen, pine } from './flora'
import { generator, patches } from './growth'
import { fences, obstacles, planters, rocks, trees } from './layout'
import { nearWater } from './pools'
import { segments } from './terrain'
import { curb, height, overpass } from './relief'

const luck = generator(23)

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
  for (const [x, z] of [[-6, -84], [38, -46], [52, -88]] as const) {
    draw('leaf', '#955445', x, -.17, z, 2.3, .59, .95)
    draw('leaf', '#efe5cd', x, .09, z, 2.21, .36, .93)
    draw('pole', '#825842', x, 2, z, .055, 5, .055)
    draw('cone', '#fff5db', x + .55, 2.57, z, 1.15, 3.64, .08, 0, 0, .29)
    draw('cone', '#dfd6bc', x - .5, 2, z, .87, 2.8, .06, 0, 0, -.34)
    draw('box', '#d56846', x + .33, 4.36, z, .65, .21, .05)
  }

  for (const [x, z, h] of trees) {
    const tree = brush(x, z, x + z), seed = Math.floor(Math.abs(x * 7.3 + z * 3.1))
    if (h >= 8) pine(tree, h * 1.25, seed)
    else aspen(tree, h * 1.12, seed, seed % 7 > 2)
  }

  // Autumn leaves collect in the gutters below the deciduous trees.
  for (const [x, z, size] of trees) {
    if (size >= 8) continue
    const edge = segments.filter(s => s.surface === 'street').map(s => s.offset({ x, z }))
      .sort((a, b) => a.distance - b.distance)[0]!
    if (edge.distance > 12 || edge.distance < 5) continue
    const nx = edge.x / edge.distance, nz = edge.z / edge.distance
    for (let i = 0; i < 42; i++) {
      const along = 3.6 * Math.sin(i * 47 + x) * Math.cos(i * 3)
      const across = edge.distance - 4.82 + 1.47 * Math.sin(29 * i + z) ** 5
      const px = x - nx * across + nz * along, pz = z - nz * across - nx * along
      const point = { x: px, z: pz }
      const color = ['#f29c2c', '#dd5129', '#fbce5e', '#b96935'][i % 4]!
      brush(px, pz, i, false, height(point) + curb(point))('litter', color, 0, .016, 0, .059, .012, .104, 0, .07)
    }
  }

  // Drifts blown across the lanes, there to be ridden through.
  for (const [x, z, spread] of [[1.8, 20, 1.1], [-1.5, 3, 1.3], [2.2, -9, 1.2], [1, -20, 1.3], [9, -25.5, 1.4],
    [19, -22.5, 1.2], [33, -24.5, 1.4], [44.5, -12, 1.3], [43, 18, 1.2], [45, 32, 1.3], [30, 40.5, 1.3], [12, 39, 1.3],
    [7, -3, 1.2], [16, -14, 1.2]] as const) {
    for (let i = 0; i < 46; i++) {
      const angle = i * 2.4, r = spread * Math.sqrt(i / 46) * (1 + .3 * Math.sin(i * 7))
      const point = { x: x + r * Math.sin(angle), z: z + 1.7 * r * Math.cos(angle) }
      brush(point.x, point.z, i * 1.7, false, height(point) + curb(point))('litter',
        ['#f29c2c', '#dd5129', '#fbce5e', '#c9743a'][i % 4]!, 0, .016, 0, .063, .012, .108, 0, .07)
    }
  }

  for (const [x, z, yaw, count] of fences) {
    const outer = count > 50
    const length = outer ? 2.5 : 2
    const timber = outer ? '#826344' : '#c5ab83'
    for (let i = 0; i < count; i += length) {
      const px = x + (yaw ? -i : 0), pz = z + (yaw ? 0 : i)
      const post = brush(px, pz, yaw)
      const run = Math.min(length, count - i - 1)
      const rise = run > 0
        ? height({ x: px + (yaw ? -run : 0), z: pz + (yaw ? 0 : run) }) - height({ x: px, z: pz }) : 0
      const slant = -Math.atan2(rise, run), reach = Math.hypot(run, rise)
      if (outer) {
        post('box', timber, 0, .49, 0, .14, 1.18, .14)
        post('box', '#6e5945', 0, 1.08, 0, .17, .065, .17)
        if (run <= 0) break
        for (const y of [.39, .83])
          post('box', timber, .06, y + rise / 2, run / 2, .08, .125, reach, 0, slant)
        continue
      }
      if (run <= 0) break
      post('box', '#8f8a80', 0, .18 + rise / 2, run / 2, .34, .56, reach, 0, slant)
      post('box', '#c4beb0', 0, .49 + rise / 2, run / 2, .42, .09, reach, 0, slant)
      for (let j = 0; j < 4; j++) {
        const pos = (j + .5) * run / 4
        const y = pos * rise / run
        post('aspen', j % 2 ? '#468659' : '#669b51', 0, .63 + y, pos, .24, .29, .34, j + .45)
        post('aspen', '#92b750', 0, .67 + y, pos, .24, .25, .27, j + 2)
        if ((i + j) % 5 === 0) post('bud', '#e8b64a', .06, .9 + y, pos, .08, .09, .08, j)
      }
    }
  }
  for (const [x, z, r] of rocks)
    brush(x, z)('leaf', '#766e60', 0, .23 * r, 0, r, .7 * r, .89 * r, x, .28)

  // The orchard: old boards around dark soil, with cabbages, lettuces and beans up their canes.
  planters.forEach(([x, z], n) => {
    const bed = resting(brush, x, z)
    bed('box', '#54402f', 0, .2, 0, 1.3, .16, 3)
    for (const side of [-1, 1]) {
      bed('box', '#8d765c', side * .67, .17, 0, .09, .36, 3.2)
      bed('box', '#9c8468', 0, .17, side * 1.56, 1.42, .36, .09)
    }
    for (let i = 0; i < 12; i++) {
      const row = i % 3 - 1, along = Math.floor(i / 3) * .76 - 1.14, wide = .3 + .07 * Math.sin(i * 7 + n), kind = (row + n + 1) % 3
      if (kind === 2) {
        bed('pole', '#b79a6b', row * .42, .8, along, .018, 1.15, .018, 0, .06 * Math.sin(i * 5), .05)
        for (let k = 0; k < 3; k++) bed('aspen', k % 2 ? '#5d9a4c' : '#79ae4f', row * .42 + .07 * Math.sin(k * 3 + i), .48 + k * .3, along + .06 * Math.cos(k * 4), .15, .2, .15, i + k)
        if (i % 2) bed('bud', '#c9402f', row * .42 + .13, .72, along, .05, .06, .05)
      } else bed('aspen', kind ? '#8fc25a' : '#6fa58b', row * .42, .34, along, wide * .62, .17, wide * .62, i)
    }
  })

  // Lawns nobody mows too often: tussocks and daisies in uneven patches.
  for (let i = 0; i < 420; i++) {
    const cx = -28 + 100 * luck(), cz = -27 + 87 * luck(), rich = luck(), reach = .4 + 1.5 * luck()
    if (patches(cx, cz, 9, 15) < .46) continue
    for (let k = 2 + Math.floor(7 * rich * rich); k > 0; k--) {
      const a = luck() * 6.3, off = reach * luck(), point = { x: cx + off * Math.sin(a), z: cz + off * Math.cos(a) }
      if (segments.some(s => s.offset(point).distance < (s.surface === 'street' ? 7.05 : 2.7)) || overpass(point) || nearWater(point, .6)
        || obstacles.some(o => Math.abs(point.x - o.x) < o.w + o.r + .3 && Math.abs(point.z - o.z) < o.d + o.r + .3)) continue
      const tuft = brush(point.x, point.z, a, false), h = .1 + .26 * rich * luck() + .08 * luck()
      for (const j of [-1, 0, 1]) tuft('tuft', j ? '#b9ca5a' : '#8fae46', j * .07, h * .45, 0, .05, h + .06, .05, j, 0, j * -.36)
      if (luck() < .22) tuft('bud', i % 3 ? '#faf1c4' : '#ecbc47', 0, h + .04, 0, .045, .045, .045)
    }
  }

  // Hand-placed drifts of grasses, reeds and meadow flowers.
  for (const [x, z, width, depth] of [[-6, 20, .4, 7], [6, 19, .42, 6], [7, 11, 1.4, 1],
    [9, 4, 2.5, 1.4], [-6, 9, .5, 2], [-6, -10, .57, 10], [6, -14, .49, 4],
    [24, 17, 5, 2], [21, 1, 5, 4], [33, -9, 4, 5], [31, 25, 5, 5],
    [-17, 19, 3, 7], [-19, -12, 4, 7], [56, 8, 5, 4], [57, 32, 4, 5],
    [21, 54, 4, 6], [-3, -31, 14, 1], [14, -31, 6, 1], [42, -31, 13, 1]] as const) {
    for (let i = 0; i < 65; i++) {
      const angle = luck() * Math.PI * 2, spread = Math.sqrt(luck())
      // Tufts keep to a few thick clumps and leave the soil between them bare.
      const thick = patches(x + width * spread * Math.sin(angle), z + depth * spread * Math.cos(angle), 2.6, 8)
      if (thick < .42) continue
      const point = { x: x + width * spread * Math.sin(angle), z: z + depth * spread * Math.cos(angle) }
      if (segments.some(s => s.offset(point).distance < (s.surface === 'street' ? 6.98 : 2.6)) || overpass(point)) continue
      const tuft = brush(point.x, point.z, angle, false)
      const h = (z === -31 ? .5 : .06) + .42 * (thick - .3) + .16 * luck()
      for (const j of [-1, 0, 1])
        tuft('tuft', j ? '#8c994a' : '#667f39', j * .058, h * .42, 0, .045, h + .09, .054, i, 0, j * -.38)
      if (z !== -31 && i % 4 === 1) {
        const stalk = .29 + h
        tuft('pole', '#517955', 0, stalk / 2, 0, .012, stalk, .012)
        for (let k = 0; k < 3; k++) {
          const r = .062 - k * .012
          tuft('bud', ['#75499c', '#ab77cc', '#efb8e8'][k]!, 0, stalk - .1 + k * .079, 0, r, .078, r)
        }
      }
      if (i % 5 === 0) tuft('bud', z === -31 ? '#966c3e' : i % 2 ? '#faf1c4' : '#ecbc47',
        0, h, 0, .05, z === -31 ? .17 : .055, .05)
    }
  }
}
