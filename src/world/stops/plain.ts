import { gabled, pane } from '../carpentry'
import { resting } from '../palette'
import type { Site } from '../sites'
import { barrel, bench, cream, glass, iron, lamp, paling, plank, quarter, stall, stone, table, timber, type Nameplate } from './parts'
import { sketchHouse } from './port'

// The plain: a funfair, an airfield, a field of balloons, an open-air cinema and a glasshouse.
export const fair = { x: 259, z: 275 }, wheel = { x: 254, z: 266, hub: 11.6, radius: 9.2 }, carousel = { x: 243, z: 283 }, swings = { x: 274, z: 266 }
export const airfield = { x: 492, z: 338 }, balloons = { x: 380, z: 474 }, cinema = { x: 382, z: 250 }, screen = { x: 364, z: 250 }
const glasshouse = { x: 72, z: 572 }
const stalls = [
  [277, 274, -quarter], [277, 281, -quarter], [277, 288, -quarter],
  [240, 269, quarter], [240, 276, quarter], [269, 290, Math.PI],
] as const
const bulbs = ['#ffc75a', '#ff8a5a', '#8fd6c2', '#f3a0c8']

export const plainPlates: readonly Nameplate[] = [
  { text: 'fair', base: { x: 254, z: 293.5 }, x: 254, up: 5, z: 293.76, yaw: 0, w: 6.8, h: 1, paint: '#b43f57' },
  { text: 'fair', base: { x: 254, z: 293.5 }, x: 254, up: 5, z: 293.24, yaw: Math.PI, w: 6.8, h: 1, paint: '#b43f57' },
  { text: 'airfield', base: airfield, x: airfield.x - 6.16, up: 5.2, z: airfield.z, yaw: -quarter, w: 7, h: .9, paint: '#2f5f88' },
  { text: 'cinema', base: { x: 397, z: 264 }, x: 397, up: 3.35, z: 261.36, yaw: Math.PI, w: 4.6, h: .62, paint: '#7c3560' },
  { text: 'balloons', base: { x: 392, z: 480 }, x: 392.1, up: 1.7, z: 480, yaw: quarter, w: 3.6, h: .62, paint: '#c0572c' },
]
export const plainLights = [
  { x: 248, up: 4, z: 288 }, { x: 260, up: 4, z: 288 }, { x: 254, up: 4, z: 272 }, { x: 274, up: 4.5, z: 266 }, { x: 268, up: 4, z: 282 },
  { x: 397, up: 3, z: 260 },
  { x: 72, up: 3.4, z: 572 }, { x: 76.8, up: 2.8, z: 572 }, { x: 84.5, up: 3.6, z: 569 }, { x: 484, up: 4, z: 338 },
]

export const plainStops: readonly Site[] = [
  {
    ...fair, room: 27,
    bodies: [
      ...[-6.2, 6.2].flatMap(dx => [-1.7, 1.7].map(dz => ({ x: wheel.x + dx, z: wheel.z + dz, w: 0, d: 0, r: .4 }))),
      { ...carousel, w: 0, d: 0, r: 3.9 },
      { ...swings, w: 0, d: 0, r: 1.5 },
      ...stalls.map(([x, z]) => ({ x, z, w: .8, d: 1.2, r: .2 })),
      ...[-4.4, 4.4].map(dx => ({ x: 254 + dx, z: 293.5, w: 0, d: 0, r: .3 })),
      { x: 259.5, z: 288.5, w: .8, d: .8, r: .2 },
      { x: 267, z: 272, w: .7, d: .7, r: .2 }, // high-striker bell tower
      { x: 265, z: 282, w: 1.1, d: .75, r: .2 }, { x: 265, z: 287, w: 1.1, d: .75, r: .2 }, // picnic tables
      { x: 247.5, z: 290.5, w: .5, d: .5, r: .2 }, // balloon cart
    ],
    near(brush) {
      const legs = brush(wheel.x, wheel.z), { hub } = wheel, tilt = Math.atan2(6.2, hub), long = Math.hypot(6.2, hub)
      for (const z of [-1.7, 1.7]) {
        for (const side of [-1, 1]) legs('box', cream, side * 3.1, hub / 2, z, .42, long, .42, 0, 0, side * tilt)
        legs('box', '#b43f57', 0, 4, z, 7.9, .26, .26)
        legs('box', '#b43f57', 0, .1, z, 13.4, .5, .9)
      }
      legs('box', plank, 0, .35, 2.9, 5, .3, 2)
      const round = brush(carousel.x, carousel.z)
      round('pole', '#7a5ca0', 0, .16, 0, 3.9, .5, 3.9)
      // Base platform for the chair swings ride in the expanded northeast wing.
      const swingBase = brush(swings.x, swings.z)
      swingBase('pole', '#2f7f8a', 0, .16, 0, 4.4, .45, 4.4)
      swingBase('pole', cream, 0, .38, 0, 4.2, .08, 4.2)
      const canopies = ['#b43f57', '#2f7f8a', '#e0a33c', '#7a5ca0', '#d9574a', '#5a9a5c'] as const
      const goods = [
        ['#d9574a', '#f1bb65'], ['#f3a0c8', '#fff3dd'], ['#6d9242', '#e8a23c'],
        ['#8fd6c2', '#b43f57'], ['#ffe066', '#d9574a'], ['#f3a0c8', '#7a5ca0'],
      ] as const
      stalls.forEach(([x, z, yaw], i) => stall(resting(brush, x, z, yaw), canopies[i]!, goods[i]!))
      // High-striker strength game tower with red column, golden bell & wooden mallet.
      const striker = brush(267, 272)
      striker('box', timber, 0, .14, 0, 1.3, .28, 1.3)
      striker('box', '#b43f57', 0, 2.3, -.25, .36, 4.4, .22)
      striker('box', cream, 0, 2.3, -.12, .22, 4.1, .05)
      striker('cone', '#f4c21f', 0, 4.68, -.25, .28, .35, .28)
      striker('glow', '#ffe3a3', 0, 4.95, -.25, .22, .22, .22)
      striker('pole', timber, .35, .45, .35, .05, .85, .05, 0, .3, .4)
      // Colourful balloon stand near the fair entrance.
      const cart = brush(247.5, 290.5)
      cart('box', '#e0a33c', 0, .55, 0, 1.1, .75, .8)
      cart('pole', timber, 0, 1.5, 0, .05, 1.9, .05)
      const balloonCols = ['#e8443a', '#f4c634', '#3ca3b0', '#f38ab8', '#9c5ad2', '#5a9a5c', '#f27828']
      balloonCols.forEach((col, i) => {
        const a = i / balloonCols.length * Math.PI * 2, r = i === 0 ? 0 : .32 + (i % 2) * .12, y = 2.65 + (i % 3) * .22
        cart('bud', col, Math.sin(a) * r, y, Math.cos(a) * r, .24, .3, .24)
      })
      // Ticket booth.
      const booth = brush(259.5, 288.5)
      booth('box', '#e0a33c', 0, 1.2, 0, 1.7, 2.6, 1.7)
      booth('pane', glass, 0, 1.7, .87, 1.1, .8, .05)
      booth('cone', '#b43f57', 0, 3, 0, 1.6, 1.1, 1.6, Math.PI / 8)
      // Entrance arch.
      const gate = brush(254, 293.5)
      for (const side of [-4.4, 4.4]) {
        gate('box', '#7a5ca0', side, 2.6, 0, .6, 5.6, .6)
        gate('leaf', '#e8c25a', side, 5.8, 0, .5, .5, .5)
      }
      gate('box', cream, 0, 5, 0, 9, 1.3, .44)
      for (let i = 0; i < 17; i++) for (const y of [4.28, 5.72]) gate('glow', bulbs[i % 4]!, -4.2 + i * .525, y, 0, .16, .16, .5)
      // Strings of coloured lights across the expanded fairground.
      const posts = [[238, 291], [279, 291], [279, 260], [238, 260]] as const
      posts.forEach(([x, z], i) => {
        const [nx, nz] = posts[(i + 1) % 4]!, post = brush(x, z), l = Math.hypot(nx - x, nz - z)
        post('pole', timber, 0, 2.3, 0, .08, 4.8, .08)
        for (let k = 1; k < 20; k++) { const t = k / 20; post('glow', bulbs[k % 4]!, (nx - x) * t, 4.6 - l * .14 * t * (1 - t), (nz - z) * t, .13, .17, .13) }
      })
      // Picnic rest area with shaded tables & benches facing the rides.
      for (const [tx, tz, col] of [[265, 282, '#d9574a'], [265, 287, '#2f7f8a']] as const) {
        table(brush, tx, tz, 0)
        const umb = brush(tx, tz)
        umb('pole', timber, 0, 1.45, 0, .06, 2.6, .06)
        umb('cone', col, 0, 2.85, 0, 1.75, .65, 1.75)
      }
      for (const [x, z, yaw] of [[247.4, 286.2, .4], [257.2, 283.6, -.35], [271.2, 276.6, -1.2], [250.2, 272.5, 2.7]] as const) {
        bench(brush, x, z, yaw)
      }
    },
    far(draw, ground) {
      const y = ground(wheel), { x, z, hub } = wheel
      for (const dz of [-1.7, 1.7]) for (const side of [-1, 1]) draw.rod([x + side * 6.2, y, z + dz], [x, y + hub, z + dz], .5, cream)
      draw.cone(swings.x, ground(swings) + 5.8, swings.z, 3.8, 1.8, 0, '#d9574a', 10)
      stalls.forEach(([sx, sz], i) => draw.box(sx, y + 1.9, sz, 2.2, 1, 2.6, 0, ['#b43f57', '#2f7f8a', '#e0a33c', '#7a5ca0', '#d9574a', '#5a9a5c'][i]!))
      draw.box(254, y + 5, 293.5, 9.4, 1.4, .5, 0, '#b43f57')
      for (const side of [-4.4, 4.4]) draw.box(254 + side, y + 2.7, 293.5, .6, 5.6, .6, 0, '#7a5ca0')
    },
  },
  {
    ...airfield, room: 15,
    bodies: [{ ...airfield, w: 5.7, d: 6.7, r: .35, solid: true }, { x: 486, z: 352, w: .8, d: 2, r: .5 }, { x: 484.6, z: 366, w: 0, d: 0, r: .2 }],
    near(brush) {
      gabled(brush(airfield.x, airfield.z, quarter), 14, 5, 12, '#c9d3d6', '#4c6f8c', cream, 2.6)
      const draw = brush(airfield.x, airfield.z)
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) draw('box', i % 2 ? '#4c6f8c' : '#5d82a0', -6.08, 2.2, side * (1 + i * 1.3), .1, 4.4, 1.26)
      draw('box', '#d9573c', -6.12, 4.55, 0, .1, .2, 11)
      for (const z of [-3.5, 0, 3.5]) pane(draw, 6.06, 2.2, z, 1.4, 1, true)
      for (let i = 0; i < 3; i++) barrel(resting(brush, airfield.x - 4.4 + i * .85, airfield.z + 7.7), 0, .47, 0)
      // Runway markings on the tar.
      for (let z = 300; z <= 396; z += 8) resting(brush, 478, z)('box', '#f3f0e4', 0, .03, 0, .34, .05, 3.6)
      for (const end of [299.5, 396.5]) for (let i = 0; i < 6; i++) resting(brush, 474.25 + i * 1.5, end)('box', '#f3f0e4', 0, .03, 0, .7, .05, 3)
      for (let z = 300; z <= 396; z += 12) for (const side of [-5.6, 5.6]) brush(478 + side, z, 0, false)('glow', '#9fd8ff', 0, .16, 0, .16, .24, .16)
      const sock = brush(484.6, 366)
      sock('pole', cream, 0, 2.8, 0, .07, 6, .07)
      for (let i = 0; i < 5; i++) sock('pole', i % 2 ? cream : '#e2572c', .35 + i * .46, 5.55 - i * .1, 0, .36 - i * .045, .47, .36 - i * .045, 0, 0, quarter + .2)
      // A little plane waiting its turn.
      const plane = resting(brush, 486, 352, -.5)
      plane('box', '#e0a33c', 0, 1.15, 0, .95, 1, 4.6)
      plane('box', cream, 0, 1.75, .5, 7.6, .13, 1.25)
      plane('box', '#e0a33c', 0, 1.35, -2.5, 2.8, .1, .8)
      plane('box', '#d9573c', 0, 1.9, -2.6, .1, 1.1, .8)
      plane('pane', glass, 0, 1.75, .2, .8, .5, 1)
      plane('box', iron, 0, 1.15, 2.42, 1.9, .16, .08, 0, 0, .5)
      for (const side of [-.7, .7]) { plane('pole', iron, side, .3, 1, .3, .16, .3, 0, 0, quarter); plane('box', iron, side * .8, .65, 1, .07, .7, .07, 0, 0, side * .3) }
      lamp(brush(484, 330, -quarter))
    },
    far(draw, ground) {
      const y = ground(airfield)
      sketchHouse(draw, airfield.x, y, airfield.z, 14, 5, 12, quarter, '#c9d3d6', '#4c6f8c', 2.6)
      for (let z = 300; z <= 396; z += 8) draw.box(478, ground({ x: 478, z }) + .1, z, .4, .1, 3.6, 0, '#f3f0e4')
      draw.box(484.6, y + 2.8, 366, .2, 6, .2, 0, cream)
    },
  },
  {
    ...balloons, room: 16,
    bodies: [{ ...balloons, w: 0, d: 0, r: 1.2 }, { x: 372, z: 482, w: 1, d: 2.2, r: .3 }, { x: 392, z: 480, w: 0, d: .9, r: .15 }],
    near(brush) {
      // Two envelopes spread out on the grass, their baskets lying beside them.
      for (const [x, z, yaw, a, b] of [[368, 466, .5, '#2f7fa8', '#f5c04a'], [391, 467, -.7, '#7a4aa0', '#f39a4a']] as const) {
        const cloth = resting(brush, x, z, yaw)
        for (let i = 0; i < 8; i++) cloth('leaf', i % 2 ? a : b, -2.1 + i * .6, .12, .4 * Math.sin(i), .52, .2 + .1 * Math.sin(i * 2), 3.6 - Math.abs(i - 3.5) * .5, .05 * i)
        resting(brush, x + 5 * Math.sin(yaw), z + 5 * Math.cos(yaw), yaw)('box', '#8a5a33', 0, .55, 0, 1.2, 1.2, 1.1, .3, quarter)
      }
      // The van that follows them wherever the wind goes.
      const van = resting(brush, 372, 482, .2)
      van('box', cream, 0, 1.25, -.3, 2, 1.8, 4)
      van('box', '#c0572c', 0, .75, 0, 2.06, .5, 4.7)
      van('box', cream, 0, 1, 2, 1.96, .9, 1)
      van('pane', glass, 0, 1.75, 1.75, 1.8, .75, .1, 0, -.25)
      for (const side of [-.95, .95]) for (const z of [-1.4, 1.5]) van('pole', '#1d2023', side, .36, z, .36, .24, .36, 0, 0, quarter)
      const board = brush(392, 480, quarter)
      for (const x of [-1.4, 1.4]) board('pole', timber, x, .9, -.08, .08, 2.6, .08)
      board('box', timber, 0, 1.7, -.02, 3.8, .8, .08)
      for (const [dx, dz] of [[-4, 3], [4, 3], [0, -5]] as const) { const peg = brush(balloons.x + dx, balloons.z + dz); peg('box', timber, 0, .15, 0, .1, .6, .1, 0, .3) }
    },
  },
  {
    ...cinema, room: 24,
    bodies: [{ ...screen, w: .3, d: 6.6, r: .3, solid: true }, { x: 397, z: 264, w: 2.6, d: 2.1, r: .3, solid: true }],
    near(brush) {
      const back = brush(screen.x, screen.z)
      back('box', '#2b3338', -.12, 5.1, 0, .3, 7.8, 13.6)
      for (const z of [-5.4, 0, 5.4]) { back('box', iron, -.5, 2.6, z, .3, 6, .3); back('box', iron, -1.7, 3, z, .22, 7, .22, 0, 0, -.42) }
      for (let i = 0; i < 9; i++) back('leaf', '#c23a5e', .3, 9.1, -6.4 + i * 1.6, .22, .22, .22, i)
      // Speaker posts between the parking rows, and low mounds to lift the front wheels.
      for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) {
        const post = brush(374 + row * 7.4, 238.5 + k * 4.6)
        post('pole', iron, 0, .55, 0, .04, 1.2, .04)
        post('box', '#e0a33c', 0, 1.2, 0, .2, .26, .34)
        if (k < 5) post('box', '#f3ecdc', 2.6, .03, 2.3, 4.4, .04, .1)
      }
      gabled(brush(397, 264), 5.4, 2.7, 4.4, '#7c3560', '#2f3f50', cream, .8)
      const bar = brush(397, 264)
      bar('pane', '#ffd98c', 0, 1.7, -2.24, 3.6, 1.1, .05)
      bar('box', plank, 0, 1.08, -2.5, 3.9, .1, .6)
      for (let i = -4; i <= 4; i++) bar('box', i % 2 ? cream : '#c23a5e', i * .5, 2.5, -2.8, .5, .07, 1.2, 0, -.34)
      for (const x of [-1.6, 0, 1.6]) { bar('pole', '#c23a5e', x, .75, -3.5, .22, .1, .22); bar('pole', iron, x, .35, -3.5, .05, .75, .05) }
      const arch = brush(405.5, 253.5)
      for (const z of [-4.6, 4.6]) arch('box', '#7c3560', 0, 1, z, .4, 2.4, .4)
      paling(brush, [405.5, 258.6], [405.5, 266], cream)
      paling(brush, [405.5, 235], [405.5, 248.4], cream)
    },
    far(draw, ground) {
      const y = ground(screen)
      draw.box(screen.x - .2, y + 5.1, screen.z, .5, 7.8, 13.6, 0, '#2b3338')
      for (const z of [-5.4, 5.4]) draw.box(screen.x - .5, y + 1, screen.z + z, .5, 3, .5, 0, iron)
      sketchHouse(draw, 397, ground({ x: 397, z: 264 }), 264, 5.4, 2.7, 4.4, 0, '#7c3560', '#2f3f50', .8)
    },
  },
  {
    ...glasshouse, room: 15,
    bodies: [
      { ...glasshouse, w: 4.1, d: 7.8, r: .3, solid: true },
      ...[-1, 1].map(side => ({ x: 81.5, z: 572 + side * 4.4, w: .6, d: 1.7, r: .2 })),
      ...[-1, 1].map(side => ({ x: 84.5, z: 572 + side * 4.4, w: .6, d: 1.7, r: .2 })),
      { x: 78.6, z: 572, w: .15, d: 1.5, r: .12 }, // pergola archway posts (wide 2.6 m centre open)
      { x: 78.5, z: 564.5, w: 1.1, d: .7, r: .2 }, // outdoor potting bench
      { x: 78.5, z: 579.5, w: 0, d: 0, r: 1.05 }, // garden lotus pond
      { x: 67.2, z: 577.5, w: 0, d: 0, r: .55 }, // rainwater barrel & cold frames
    ],
    near(brush) {
      const draw = brush(glasshouse.x, glasshouse.z), white = '#eef2ee', sage = '#3a6f52', clay = '#b86446'
      const leaf = ['#4f8f4a', '#6da84f', '#3f7a52', '#8fbf5a', '#2f6b49'], blooms = ['#e9604a', '#f3a0c8', '#ecbc47', '#ab77cc', '#fff6e4']
      // Brick plinth & cream stone coping ledge all around the conservatory base.
      draw('box', '#a95d44', 0, .42, 0, 8.3, .92, 15.7)
      draw('box', cream, 0, .92, 0, 8.5, .14, 15.9)
      draw('box', '#5e4b3a', 0, .96, 0, 7.6, .08, 15)

      // Lush botanical interior: 2 tropical palms, 3 fruiting citrus trees, tiered potting benches, hanging ferns & warm grow-lights.
      for (const [px, pz, h] of [[-1.2, -2.2, 4.4], [1.1, 2.8, 4.1]] as const) {
        draw('pole', '#7a5638', px, h * .55, pz, .18, h, .18)
        for (let i = 0; i < 8; i++) {
          const a = i * .785
          draw('leaf', i % 2 ? '#4f8f4a' : '#3f7a52', px + Math.sin(a) * 1.15, h + .25 - .12 * (i % 2), pz + Math.cos(a) * 1.15, .95, .1, .36, a + quarter, .28)
        }
      }
      for (const [cx, cz, fruit] of [[-2.4, 3.8, '#f4c21f'], [2.2, -4.6, '#f07828'], [-2.2, -5.6, '#f4c21f']] as const) {
        draw('pole', '#5e4532', cx, 1.4, cz, .12, 1.4, .12)
        draw('pole', clay, cx, 1.05, cz, .36, .52, .36)
        draw('aspen', '#4d8746', cx, 2.45, cz, .92, .95, .92, cx + cz)
        for (let f = 0; f < 5; f++) draw('bud', fruit, cx + Math.sin(f * 1.3) * .52, 2.3 + (f % 2) * .35, cz + Math.cos(f * 1.3) * .52, .12, .12, .12)
      }
      // Interior wooden nursery tables lined with terracotta pots and exotic blooms.
      for (const side of [-1, 1]) {
        for (const z of [-4.4, 0, 4.4]) {
          draw('box', plank, side * 2.65, 1.48, z, 1.35, .1, 3.2)
          for (const dz of [-1.2, 1.2]) draw('pole', timber, side * 2.65, 1.15, z + dz, .07, .65, .07)
          for (let p = 0; p < 5; p++) {
            const pz = z - 1.2 + p * .6, px = side * (2.45 + (p % 2) * .35)
            draw('pole', clay, px, 1.66, pz, .16, .24, .16)
            draw('leaf', leaf[(p + Math.abs(z)) % leaf.length]!, px, 1.9, pz, .26, .22, .26, p)
            if (p % 2 === 0) draw('bud', blooms[(p + (side > 0 ? 1 : 0)) % blooms.length]!, px, 2.1, pz, .12, .12, .12)
          }
        }
      }
      // Hanging fern baskets and glowing warm conservatory lamps along the central ridge.
      for (const z of [-5.2, -2.6, 0, 2.6, 5.2]) {
        draw('pole', iron, 0, 4.75, z, .025, 1.2, .025)
        draw('glow', '#ffe3a3', 0, 4.15, z, .22, .26, .22)
      }
      for (const z of [-4.2, 1.4, 4.8]) for (const side of [-1, 1]) {
        draw('pole', iron, side * 1.85, 3.7, z, .02, .9, .02)
        draw('pole', clay, side * 1.85, 3.22, z, .24, .22, .24)
        draw('leaf', '#5a944a', side * 1.85, 3.12, z, .46, .24, .46, z)
      }

      // Victorian conservatory iron-and-white frame, continuous glazed bays & raised roof lantern cupola.
      for (let k = 0; k <= 10; k++) {
        const z = -7.7 + k * 1.54
        for (const side of [-1, 1]) {
          draw('box', white, side * 4, 2.2, z, .11, 2.65, .11)
          draw('box', white, side * 2.02, 4.55, z, 4.5, .1, .1, 0, 0, side * -.48)
        }
      }
      for (const side of [-1, 1]) {
        for (const y of [1.0, 2.25, 3.5]) draw('box', white, side * 4, y, 0, .12, .1, 15.6)
        for (const [x, y] of [[2.7, 4.18], [1.4, 4.86]] as const) draw('box', white, side * x, y, 0, .09, .09, 15.6)
        // Translucent glazed panels along alternating wall bays and roof skylights.
        for (let k = 0; k < 10; k++) {
          if (side > 0 && (k === 4 || k === 5)) continue // entrance bay
          draw('pane', '#c8e9e7', side * 3.98, 2.25, -6.93 + k * 1.54, .03, 2.3, 1.38)
          if (k % 2 === 0) draw('pane', '#d4f0ee', side * 2.1, 4.5, -6.93 + k * 1.54, 3.9, .03, 1.38, 0, 0, side * -.48)
        }
        for (const x of [-2.7, -1.35, 1.35, 2.7]) draw('box', white, x, 2.6 + .2 * (2.7 - Math.abs(x)), side * 7.7, .09, 3.6, .09)
        draw('box', white, 0, 3.5, side * 7.7, 8.1, .11, .11)
        draw('pane', '#c8e9e7', 0, 2.25, side * 7.68, 7.6, 2.3, .03)
      }
      // Ornate central raised roof lantern / clerestory ridge with brass cresting finials.
      draw('box', white, 0, 5.85, 0, 1.45, .65, 11.4)
      draw('pane', '#d8f2f0', 0, 5.85, 0, 1.5, .45, 11)
      draw('box', sage, 0, 6.22, 0, 1.7, .14, 11.8)
      for (const z of [-5.7, 0, 5.7]) {
        draw('pole', '#e0b85c', 0, 6.55, z, .05, .65, .05)
        draw('leaf', '#e0b85c', 0, 6.9, z, .16, .18, .16)
      }

      // East entrance porch with French conservatory doors, glazed canopy & hanging lanterns.
      draw('box', sage, 4.06, 2.05, 0, .14, 2.35, 2.6)
      for (const dz of [-.58, .58]) {
        draw('pane', '#d4f0ee', 4.14, 2.22, dz, .04, 1.65, .92)
        draw('box', '#e0b85c', 4.16, 1.85, dz * .28, .06, .22, .05)
      }
      draw('box', white, 4.7, 3.35, 0, 1.45, .12, 3.1, 0, 0, -.16)
      for (const dz of [-1.38, 1.38]) {
        draw('pole', white, 5.3, 1.95, dz, .08, 2.7, .08)
        draw('glow', '#ffe3a3', 5.3, 2.95, dz, .18, .24, .18)
      }

      // Outdoor floral pergola archway & stone stepping path leading into the nursery garden.
      const arch = resting(brush, 78.6, 572)
      for (const dz of [-1.45, 1.45]) arch('pole', timber, 0, 1.45, dz, .11, 2.9, .11)
      for (let r = -2; r <= 2; r++) arch('box', timber, r * .28, 2.92, 0, .1, .09, 3.4)
      for (let v = 0; v < 10; v++) {
        arch('leaf', v % 2 ? '#4d8746' : '#5f9a4e', -.35 + (v % 3) * .35, 3.05, -1.3 + v * .28, .38, .22, .38, v)
        if (v % 2 === 0) arch('bud', v % 4 ? '#f3a0c8' : '#e9604a', -.25 + (v % 3) * .25, 3.16, -1.2 + v * .28, .14, .14, .14)
      }
      for (let s = 0; s < 5; s++) {
        resting(brush, 77.2 + s * 1.45, 572 + Math.sin(s * 1.1) * .25)('pole', '#c9beaa', 0, .03, 0, .52, .05, .44)
      }

      // Four lush raised nursery flowerbeds (tulips, lavender, sunflowers & roses).
      const bedPalette = [
        ['#e9604a', '#f2cf72'], ['#ab77cc', '#c8a6e8'], ['#ecbc47', '#f07828'], ['#efb8e8', '#e9604a'],
      ] as const
      let bIdx = 0
      for (const bx of [81.5, 84.5]) for (const side of [-1, 1]) {
        const bed = resting(brush, bx, 572 + side * 4.4), [c1, c2] = bedPalette[bIdx++ % 4]!
        bed('box', timber, 0, .28, 0, 1.2, .52, 3.4)
        bed('box', '#5c4532', 0, .52, 0, 1.04, .06, 3.22)
        for (let i = 0; i < 12; i++) {
          const lx = .28 * Math.sin(i * 3.1), lz = -1.45 + i * .26
          bed('leaf', '#558c44', lx, .66, lz, .22, .22, .22, i)
          bed('bud', i % 2 ? c1 : c2, lx, .82, lz, .14, .16, .14, i)
        }
      }

      // Outdoor gardener's potting station: table, clay pots, watering can, soil bags & flower wheelbarrow.
      const pot = resting(brush, 78.5, 564.5, .2)
      pot('box', plank, 0, .82, 0, 2.2, .09, 1.1)
      for (const sx of [-.95, .95]) for (const sz of [-.42, .42]) pot('pole', timber, sx, .41, sz, .08, .82, .08)
      for (const [tx, tz, h] of [[-.7, -.15, .28], [-.4, .2, .22], [.1, -.1, .32], [.65, .15, .24]] as const) {
        pot('pole', clay, tx, .86 + h / 2, tz, .13, h, .13)
        pot('leaf', '#5a8e43', tx, .88 + h + .1, tz, .2, .18, .2, tx * 4)
      }
      // Bright green watering can & yellow wheelbarrow beside the table.
      pot('pole', '#3f8f66', .82, 1.04, -.22, .14, .28, .14)
      pot('pole', '#3f8f66', 1.0, 1.12, -.22, .035, .32, .035, 0, 0, -.75)
      pot('box', '#d6c6a4', -.55, .18, .1, .56, .28, .36, .2)
      pot('box', '#efac39', 1.75, .42, .35, .74, .34, .5, -.35)
      pot('leaf', '#5a8e43', 1.75, .64, .35, .42, .22, .34, 1)
      pot('bud', '#e9604a', 1.75, .78, .35, .16, .14, .16)

      // Small stone lotus pond & birdbath on the south garden lawn + rainwater barrel & cold frames behind.
      const pool = resting(brush, 78.5, 579.5)
      pool('pole', stone, 0, .18, 0, 1.12, .36, 1.12)
      pool('pole', '#4db8c4', 0, .34, 0, .94, .06, .94)
      for (const [lx, lz] of [[-.35, .2], [.32, -.25], [.12, .38]] as const) {
        pool('pole', '#4d8c46', lx, .38, lz, .22, .03, .22)
        pool('bud', '#f3a0c8', lx, .44, lz, .1, .1, .1)
      }
      const barrel = resting(brush, 67.2, 577.5)
      barrel('pole', '#7a5234', 0, .5, 0, .42, 1.0, .42)
      barrel('pole', '#469ca8', 0, .99, 0, .36, .04, .36)
      for (const z of [567, 571]) {
        const frame = resting(brush, 66.8, z)
        frame('box', timber, 0, .24, 0, 1.4, .46, 2.2)
        frame('pane', '#cfe8e6', 0, .52, 0, 1.46, .06, 2.24, 0, 0, .18)
      }
      bench(brush, 86.2, 572, -quarter)
      lamp(brush(84.5, 569, Math.PI), 3.6)
    },
    far(draw, ground) {
      const y = ground(glasshouse), { x, z } = glasshouse
      draw.box(x, y + 1.8, z, 8, 3.4, 15.4, 0, '#a9cdc4')
      draw.gable(x, y + 3.5, z, 15.6, 2, 8.4, quarter, '#d3e6e0')
      draw.box(x, y + 5.8, z, 1.5, .7, 11.4, 0, '#3a6f52')
    },
  },
]
