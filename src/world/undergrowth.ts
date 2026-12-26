import { floorAt, lagoonAt, mysticWood } from './country'
import { fieldsNear } from './fields'
import { generator, patches } from './growth'
import type { Brush } from './palette'
import { tooSteep } from './relief'
import { stretches, type Stretch } from './roadmesh'
import { clearGround } from './junctions'
import { open, type Zone } from './zones'
import { plot } from './plot'

const blooms = ['#efb8e8', '#faf1c4', '#ecbc47', '#ab77cc', '#e9604a'], stone = '#8f897f'

// Low plants, only worth drawing around the rider: crops, grass by the roads and tussocks.
export function* undergrowth({ key, west, north, sites }: Zone, roads: readonly Stretch[], brush: Brush) {
  const luck = generator(key * 5113 + 17), { size } = plot
  let work = 0
  const crops = fieldsNear(west + size / 2, north + size / 2), all = new Set([...crops, ...[[0, 0], [1, 0], [0, 1], [1, 1]].flatMap(([a, b]) => [...fieldsNear(west + a! * (size - .1), north + b! * (size - .1))])])
  for (const f of all) {
    const [across, along] = f.crop === 'wheat' ? [1.05, .95] : f.crop === 'lavender' ? [1.7, .8] : f.crop === 'vine' ? [2.6, 1.15] : [1.6, 1.3]
    const first = Math.ceil((Math.max(west, f.x - f.w) - f.x) / across), rows = Math.ceil((Math.max(north, f.z - f.d) - f.z) / along)
    for (let i = first; f.x + i * across < Math.min(west + size, f.x + f.w); i++) for (let j = rows; f.z + j * along < Math.min(north + size, f.z + f.d); j++) {
      const x = f.x + i * across, z = f.z + j * along
      if (++work % 40 === 0) yield
      const inset = Math.min(f.w - Math.abs(x - f.x), f.d - Math.abs(z - f.z)), vigour = patches(x, z, 6, 13), r = luck(), turn = luck(), stray = f.crop === 'wheat' ? .9 : .25
      if (inset < 3.2 * patches(x, z, 3.4, 14) - .7 || luck() < .04 + 1.6 * Math.max(0, .36 - vigour)) continue
      const p = { x: x + stray * (luck() - .5) + .55 * Math.sin(z * .23 + f.x), z: z + .4 * (luck() - .5) }
      if (!clearGround(p, .8)) continue
      if (f.crop === 'vine') {
        // Trellised rows: a post now and then, leaves over the wires and dark grapes below.
        const draw = brush(p.x, z, 0, false), h = 1.05 + .3 * vigour
        if (j % 4 === 0) draw('pole', '#7a5638', 0, .7, 0, .05, 1.6, .05)
        draw('pole', '#5b4030', 0, .35, 0, .045, .75, .045, 0, .2 * (r - .5))
        draw('aspen', r > .5 ? '#6f9a3d' : '#84a846', 0, h, 0, .3 + .1 * r, .34, .62, turn * 6)
        if (r > .3) draw('bud', '#54306b', .17, h - .3, .2 * (turn - .5), .07, .13, .07)
        continue
      }
      const draw = brush(p.x, p.z, f.crop === 'sunflower' ? Math.PI / 2 + turn - .5 : turn * 6, false)
      if (f.crop === 'wheat') {
        const h = (.62 + .3 * r) * (.7 + .6 * vigour)
        draw('tuft', r > .5 ? '#e0b34a' : '#cf9a35', 0, h * .45, 0, .2 + .1 * r, h, .2 + .1 * r, 0, .12 * (turn - .5))
        draw('tuft', '#f0cd6c', .27, h * .5, .2, .15, h * 1.14, .15, 1, 0, .22 * (r - .3))
      } else if (f.crop === 'lavender') {
        const h = (.36 + .18 * r) * (.75 + .5 * vigour)
        draw('leaf', '#6d8a5b', 0, h * .3, 0, h * .8, h * .5, h * .8, turn * 6)
        for (let k = 0; k < 4; k++) {
          const a = k * 1.57 + turn, out = h * (.2 + .34 * ((k * .618 + r) % 1))
          draw('tuft', (k + r * 9) % 3 > 1.4 ? '#8a5cc2' : '#a67ad6', Math.sin(a) * out, h * .92, Math.cos(a) * out, .07, h * (.8 + .4 * ((k * .37 + r) % 1)), .07, a, .35)
        }
      } else {
        const h = (1.05 + .75 * r) * (.75 + .45 * vigour)
        draw('pole', '#5c7f35', 0, h / 2, 0, .035, h, .035)
        draw('leaf', '#6f9a3d', .16, h * .55, 0, .24, .03, .14, r, 0, .4)
        draw('cone', '#f7b521', 0, h, .07, .3, .09, .3, 0, -1.25)
        draw('leaf', '#5b3520', 0, h + .02, .13, .14, .14, .05)
      }
    }
  }
  const tuft = (p: { x: number, z: number }, h: number, wide: number, tones: readonly [string, string]) => {
    const draw = brush(p.x, p.z, luck() * 6, false)
    for (const k of [-1, 0, 1]) draw('tuft', tones[k ? 0 : 1], k * .08, h * .45, 0, wide, h + .1, wide, k, 0, k * -.34)
    return draw
  }
  // Along the roads.
  for (const { route, first, last } of roads) for (let i = first + 1; i <= last; i++) {
    const a = route.points[i - 1]!, b = route.points[i]!, l = Math.hypot(b.x - a.x, b.z - a.z)
    for (let k = 0; k < 12; k++) {
      const t = luck(), side = luck() < .5 ? -1 : 1, off = route.width / 2 + .5 + 4.2 * luck() ** 2
      const p = { x: a.x + (b.x - a.x) * t - (b.z - a.z) / l * side * off, z: a.z + (b.z - a.z) * t + (b.x - a.x) / l * side * off }
      const thick = patches(p.x, p.z, 4.5, 9)
      if (thick < .44 || floorAt(p.x, p.z) || lagoonAt(p.x, p.z) < 1.02 || !clearGround(p, .4) || tooSteep(p) || sites.some(o => Math.hypot(p.x - o.x, p.z - o.z) < o.room)) continue
      const h = .1 + .55 * (thick - .4) + .24 * luck() ** 2, draw = tuft(p, h, .06, ['#b3c458', '#8bab45'])
      if (k % 4 === 0) draw('bud', blooms[Math.floor(patches(p.x, p.z, 11, 12) * 9) % 5]!, .05, h + .06, .04, .06, .06, .06)
      if (k === 7 && i % 3 === 0) draw('leaf', stone, .3, .05, .2, .22, .16, .19, i)
    }
    yield
  }
  // Tussocks on open ground, with one kind of flower to each.
  for (let i = 0; i < 95; i++) {
    const cx = west + size * luck(), cz = north + size * luck(), rich = luck(), reach = .5 + 1.9 * luck()
    if (i % 4 === 0) yield
    if (patches(cx, cz, 17, 10) < .43) continue
    const bloom = blooms[Math.floor(patches(cx, cz, 26, 11) * 9) % 5]!
    for (let k = 2 + Math.floor(10 * rich ** 2 * reach / 2); k > 0; k--) {
      const a = luck() * 6.3, off = luck() ** .8, p = { x: cx + reach * off * Math.sin(a), z: cz + reach * off * Math.cos(a) }
      if (!open(p, .5, sites) || tooSteep(p)) continue
      const h = (.2 + .42 * rich * (1 - off * .7)) * (.7 + .6 * luck()), draw = tuft(p, h, .05 + .07 * h, ['#bccb5c', '#93b048'])
      if (luck() < .3 * rich) draw('bud', bloom, 0, h + .07, 0, .06, .06, .06)
    }
  }
  // Rich mossy floor flora inside Bosque Misterioso: giant ferns, woodland toadstools, mossy boulders & fallen logs.
  if (mysticWood(west + size / 2, north + size / 2) > .05) {
    const caps = ['#5ef2dc', '#c48cff', '#e68c4c', '#f2e8cf', '#d9574a'] as const
    for (let i = 0; i < 85; i++) {
      if (i % 6 === 0) yield
      const x = west + size * luck(), z = north + size * luck()
      if (mysticWood(x, z) < .2 || !open({ x, z }, .6, sites) || tooSteep({ x, z })) continue
      const pick = luck(), draw = brush(x, z, luck() * 6.3, false)
      if (pick < .52) {
        // Lush radiating woodland fern rosette.
        const s = .65 + .65 * luck()
        for (let f = 0; f < 6; f++) {
          const a = f * 1.047 + .2 * luck()
          draw('leaf', f % 2 ? '#2f6d4a' : '#448754', Math.sin(a) * .36 * s, .24 * s, Math.cos(a) * .36 * s, .55 * s, .08 * s, .22 * s, a + Math.PI / 2, .42)
        }
      } else if (pick < .78) {
        // Cluster of forest mushrooms & glowing woodland toadstools.
        const cap = caps[Math.floor(luck() * caps.length)]!
        for (let m = 0; m < 3; m++) {
          const s = .22 + .24 * luck(), dx = (m - 1) * .22, dz = (m % 2 ? .14 : -.12)
          draw('pole', '#ebe3cf', dx, s * .42, dz, s * .14, s * .84, s * .14)
          draw('cone', cap, dx, s * .9, dz, s * .56, s * .34, s * .56)
        }
      } else if (pick < .91) {
        // Moss-draped woodland boulder with a tiny fern beside it.
        const s = .45 + .45 * luck()
        draw('leaf', '#5d665f', 0, s * .3, 0, s, s * .62, s * .85, i)
        draw('leaf', '#42764c', .1 * s, s * .58, -.08 * s, s * .72, s * .25, s * .65, i + 3)
      } else {
        // Fallen mossy forest log with mushrooms sprouting along its bark.
        const len = 1.6 + 1.4 * luck()
        draw('pole', '#4c3629', 0, .18, 0, .2, len, .2, 0, 0, Math.PI / 2)
        draw('leaf', '#3e724a', .25, .36, 0, .5, .14, .26, i)
        draw('cone', caps[i % 2]!, -.35, .44, .05, .16, .12, .16)
      }
    }
  }
}

// Roads that belong to each zone, by the middle of every stretch.
export const stretchesIn = ({ west, north }: Pick<Zone, 'west' | 'north'>, size = plot.size) =>
  stretches.filter(o => o.x >= west && o.x < west + size && o.z >= north && o.z < north + size)
