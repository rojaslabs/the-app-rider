import { gabled, pane } from '../carpentry'
import { resting } from '../palette'
import type { Site } from '../sites'
import { barrel, bench, cream, glass, iron, lamp, paling, plank, quarter, stall, stone, timber, type Nameplate } from './parts'
import { sketchHouse } from './port'

// The plain: a funfair, an airfield, a field of balloons, an open-air cinema and a glasshouse.
export const fair = { x: 254, z: 276 }, wheel = { x: 254, z: 266, hub: 11.6, radius: 9.2 }, carousel = { x: 243, z: 283 }
export const airfield = { x: 492, z: 338 }, balloons = { x: 380, z: 474 }, cinema = { x: 382, z: 250 }, screen = { x: 364, z: 250 }
const glasshouse = { x: 72, z: 572 }
const stalls = [[267, 272, -quarter], [267, 279, -quarter], [267, 286, -quarter], [241, 270, quarter]] as const
const bulbs = ['#ffc75a', '#ff8a5a', '#8fd6c2', '#f3a0c8']

export const plainPlates: readonly Nameplate[] = [
  { text: 'fair', base: { x: 254, z: 293.5 }, x: 254, up: 5, z: 293.76, yaw: 0, w: 6.8, h: 1, paint: '#b43f57' },
  { text: 'fair', base: { x: 254, z: 293.5 }, x: 254, up: 5, z: 293.24, yaw: Math.PI, w: 6.8, h: 1, paint: '#b43f57' },
  { text: 'airfield', base: airfield, x: airfield.x - 6.16, up: 5.2, z: airfield.z, yaw: -quarter, w: 7, h: .9, paint: '#2f5f88' },
  { text: 'cinema', base: { x: 397, z: 264 }, x: 397, up: 3.35, z: 261.36, yaw: Math.PI, w: 4.6, h: .62, paint: '#7c3560' },
  { text: 'balloons', base: { x: 392, z: 480 }, x: 392.1, up: 1.7, z: 480, yaw: quarter, w: 3.6, h: .62, paint: '#c0572c' },
]
export const plainLights = [
  { x: 248, up: 4, z: 288 }, { x: 260, up: 4, z: 288 }, { x: 254, up: 4, z: 272 }, { x: 397, up: 3, z: 260 }, { x: 72, up: 3, z: 572 }, { x: 484, up: 4, z: 338 },
]

export const plainStops: readonly Site[] = [
  {
    ...fair, room: 23,
    bodies: [
      ...[-6.2, 6.2].flatMap(dx => [-1.7, 1.7].map(dz => ({ x: wheel.x + dx, z: wheel.z + dz, w: 0, d: 0, r: .4 }))), { ...carousel, w: 0, d: 0, r: 3.9 },
      ...stalls.map(([x, z]) => ({ x, z, w: .8, d: 1.2, r: .2 })), ...[-4.4, 4.4].map(dx => ({ x: 254 + dx, z: 293.5, w: 0, d: 0, r: .3 })),
      { x: 259.5, z: 288.5, w: .8, d: .8, r: .2 },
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
      stalls.forEach(([x, z, yaw], i) => stall(resting(brush, x, z, yaw), ['#b43f57', '#2f7f8a', '#e0a33c', '#7a5ca0'][i]!, [['#d9574a', '#f1bb65'], ['#f3a0c8', '#fff3dd'], ['#6d9242', '#e8a23c'], ['#8fd6c2', '#b43f57']][i]!))
      const booth = brush(259.5, 288.5)
      booth('box', '#e0a33c', 0, 1.2, 0, 1.7, 2.6, 1.7)
      booth('pane', glass, 0, 1.7, .87, 1.1, .8, .05)
      booth('cone', '#b43f57', 0, 3, 0, 1.6, 1.1, 1.6, Math.PI / 8)
      const gate = brush(254, 293.5)
      for (const side of [-4.4, 4.4]) {
        gate('box', '#7a5ca0', side, 2.6, 0, .6, 5.6, .6)
        gate('leaf', '#e8c25a', side, 5.8, 0, .5, .5, .5)
      }
      gate('box', cream, 0, 5, 0, 9, 1.3, .44)
      for (let i = 0; i < 17; i++) for (const y of [4.28, 5.72]) gate('glow', bulbs[i % 4]!, -4.2 + i * .525, y, 0, .16, .16, .5)
      // Strings of coloured lights across the ground.
      const posts = [[240, 291], [268, 291], [268, 264], [240, 263]] as const
      posts.forEach(([x, z], i) => {
        const [nx, nz] = posts[(i + 1) % 4]!, post = brush(x, z), l = Math.hypot(nx - x, nz - z)
        post('pole', timber, 0, 2.3, 0, .08, 4.8, .08)
        for (let k = 1; k < 16; k++) { const t = k / 16; post('glow', bulbs[k % 4]!, (nx - x) * t, 4.6 - l * .2 * t * (1 - t), (nz - z) * t, .13, .17, .13) }
      })
      for (const [x, z, yaw] of [[-7, 9, 1], [4, 6, -.4]] as const) bench(brush, fair.x + x, fair.z + z, yaw)
    },
    far(draw, ground) {
      const y = ground(wheel), { x, z, hub } = wheel
      for (const dz of [-1.7, 1.7]) for (const side of [-1, 1]) draw.rod([x + side * 6.2, y, z + dz], [x, y + hub, z + dz], .5, cream)
      stalls.forEach(([sx, sz], i) => draw.box(sx, y + 1.9, sz, 2.2, 1, 2.6, 0, ['#b43f57', '#2f7f8a', '#e0a33c', '#7a5ca0'][i]!))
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
    ...glasshouse, room: 13,
    bodies: [{ ...glasshouse, w: 3.9, d: 7.6, r: .3, solid: true }, ...[-1, 1].map(side => ({ x: 81, z: 572 + side * 4, w: .5, d: 1.6, r: .2 }))],
    near(brush) {
      const draw = brush(glasshouse.x, glasshouse.z), white = '#eef2ee', leaf = ['#4f8f4a', '#6da84f', '#3f7a52', '#8fbf5a']
      draw('box', stone, 0, .1, 0, 8.2, 1.1, 15.6)
      // What grows inside shows through the panes.
      for (let i = 0; i < 26; i++) {
        const x = -2.8 + (i % 4) * 1.85, z = -6.6 + i * .52
        draw('aspen', leaf[i % 4]!, x, 1.5 + .5 * Math.sin(i * 3), z, .8, 1 + .4 * Math.sin(i * 5), .7, i)
        if (i % 3 === 0) draw('bud', ['#e9604a', '#f3a0c8', '#ecbc47'][i % 9 / 3]!, x, 2.3, z, .16, .16, .16)
      }
      draw('pole', '#7a5638', 0, 2.6, 0, .16, 4, .16)
      for (let i = 0; i < 7; i++) draw('leaf', '#4f8f4a', Math.sin(i * .9) * 1, 4.6 - .1 * (i % 2), Math.cos(i * .9) * 1, .9, .09, .34, i * .9 + quarter, .25)
      for (let k = 0; k <= 10; k++) {
        const z = -7.7 + k * 1.54
        for (const side of [-1, 1]) {
          draw('box', white, side * 4, 2, z, .1, 2.9, .1)
          draw('box', white, side * 2.02, 4.5, z, 4.5, .1, .1, 0, 0, side * -.48)
        }
      }
      for (const side of [-1, 1]) {
        for (const y of [.75, 2.1, 3.45]) draw('box', white, side * 4, y, 0, .1, .1, 15.5)
        for (const [x, y] of [[2.7, 4.15], [1.4, 4.85]] as const) draw('box', white, side * x, y, 0, .08, .08, 15.5)
        // Panes only here and there: glass that hides nothing.
        for (let k = 0; k < 10; k += 3) draw('pane', '#cfe8e6', side * 4, 1.4, -6.93 + k * 1.54, .03, 1.2, 1.4)
        for (const x of [-2.7, -1.35, 1.35, 2.7]) draw('box', white, x, 2.6 + .2 * (2.7 - Math.abs(x)), side * 7.7, .08, 3.6, .08)
        draw('box', white, 0, 3.45, side * 7.7, 8, .1, .1)
      }
      draw('box', white, 0, 5.55, 0, .3, .18, 15.7)
      draw('box', '#3f7a52', 4.05, 1.7, 0, .12, 2.4, 1.5)
      for (const side of [-1, 1]) {
        const bed = resting(brush, 81, 572 + side * 4)
        bed('box', timber, 0, .3, 0, 1.1, .5, 3.4)
        for (let i = 0; i < 9; i++) bed('bud', ['#e9604a', '#ecbc47', '#ab77cc', '#efb8e8'][i % 4]!, .3 * Math.sin(i * 4), .72, -1.5 + i * .37, .15, .2, .15, i)
      }
      bench(brush, glasshouse.x + 6.2, glasshouse.z, quarter)
    },
    far(draw, ground) {
      const y = ground(glasshouse), { x, z } = glasshouse
      draw.box(x, y + 1.8, z, 8, 3.4, 15.4, 0, '#a9cdc4')
      draw.gable(x, y + 3.5, z, 15.6, 2, 8.4, quarter, '#d3e6e0')
    },
  },
]
