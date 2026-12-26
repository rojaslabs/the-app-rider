import { gabled, pane, roofSheet } from '../carpentry'
import { resting, type Brush } from '../palette'
import type { Site } from '../sites'
import { barrel, bench, cream, glass, iron, lamp, paling, plank, quarter, stone, timber, type Nameplate } from './parts'
import { sketchHouse } from './port'

// The sierra, the pine forest and the shores: an observatory, a ruined castle, a mine and more.
export const observatory = { x: -263, z: 543, r: 4.4, wall: 4.4 }, mine = { x: -362, z: 588, hub: 9.4 }
const castle = { x: -152, z: 501 }, giant = { x: -334, z: 334 }, treehouse = { x: -264, z: 125 }, wreck = { x: -186, z: -27.5 }, beach = { x: 212, z: -18 }

export const wildPlates: readonly Nameplate[] = [
  { text: 'observatory', base: { x: -252, z: 552 }, x: -252, up: 1.6, z: 552.1, yaw: 0, w: 3.8, h: .62, paint: '#2f3f6a' },
  { text: 'mine', base: { x: -352, z: 584 }, x: -352.55, up: 3.55, z: 588, yaw: quarter, w: 3.8, h: .7, paint: '#4a3a30' },
  { text: 'giant', base: { x: -326, z: 330 }, x: -325.9, up: 1.5, z: 330, yaw: quarter, w: 3.2, h: .62, paint: '#3f5a3c' },
]
export const wildLights = [
  { x: -256, up: 3, z: 550 }, { x: -352, up: 3, z: 588 }, { x: -264, up: 5.6, z: 125 },
  { x: -180, up: 3.6, z: 250 }, { x: -180, up: 2.3, z: 262 },
  { x: -328, up: 3.4, z: 778 }, { x: -339, up: 4.5, z: 778 },
]

// The castle: towers with what is left of their height, and walls between them, broken here and there.
const towers = [[-11, -9, 9.4], [11, -9, 5.2], [11, 9, 7.4], [-11, 9, 3]] as const
type Course = { x: number, z: number, along: boolean, h: number }
const walls: Course[] = []
for (let i = 0; i < 9; i++) for (const side of [-1, 1]) {
  const u = -9 + i * 2.25, h = 3.6 - 2.4 * Math.abs(Math.sin(i * 1.9 + side))
  // Open towards the path, and where the north wall fell.
  if (side > 0 ? i < 3 || i > 4 : i !== 6) walls.push({ x: u, z: side * 9, along: true, h })
  if (i < 8 && !(side < 0 && i === 4)) walls.push({ x: side * 11, z: -7.9 + i * 2.25, along: false, h: 3.8 - 2.2 * Math.abs(Math.sin(i * 2.3 - side)) })
}

const trunks = [[-3.2, -1.4, 1.1], [3.4, 1.2, 1]] as const
const umbrellas = [[-15, 1, '#d9574a'], [-9, -3.4, '#2f7f8a'], [-3, .4, '#e0a33c'], [9, -3, '#7a5ca0'], [15, .6, '#d9574a'], [20, -3.4, '#2f7f8a']] as const

function sign(brush: Brush, x: number, z: number, yaw: number, w: number) {
  const board = brush(x, z, yaw)
  for (const side of [-1, 1]) board('pole', timber, side * w * .4, .85, -.06, .08, 2.6, .08)
  board('box', timber, 0, 1.55, .02, w + .2, .82, .08)
}

export const wildStops: readonly Site[] = [
  {
    ...observatory, room: 14,
    bodies: [{ x: observatory.x, z: observatory.z, w: 0, d: 0, r: observatory.r + .2, solid: true }, { x: observatory.x - 6.6, z: observatory.z, w: 2.6, d: 2, r: .3, solid: true }, { x: -252, z: 552, w: 1.6, d: 0, r: .15 }, { x: -257, z: 536, w: 0, d: 0, r: .5 }],
    near(brush) {
      const draw = brush(observatory.x, observatory.z), { r, wall } = observatory
      draw('pole', stone, 0, -.3, 0, r + .35, 1.5, r + .35)
      draw('pole', '#eef0ea', 0, wall / 2, 0, r, wall, r)
      draw('pole', '#c9d0d2', 0, wall, 0, r + .22, .3, r + .22)
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + .4
        draw('box', '#d6d9d2', Math.sin(a) * r, wall / 2, Math.cos(a) * r, .5, wall, .3, a)
        if (i % 2) draw('pane', glass, Math.sin(a + .39) * r, 2.3, Math.cos(a + .39) * r, .8, 1.2, .14, a + .39)
      }
      draw('box', '#2f3f6a', 0, 1.2, r + .02, 1.3, 2.4, .2)
      for (let i = 0; i < 3; i++) draw('box', stone, 0, .12 - i * .16, r + .7 + i * .45, 2.2, .3, .5)
      gabled(brush(observatory.x - 6.6, observatory.z), 5.4, 2.7, 4.2, '#eef0ea', '#2f3f6a', '#c9d0d2', 1.2)
      pane(draw, -6.6, 1.6, 2.14, 1.6, .9, false)
      // A brass telescope outside, for whoever cannot wait.
      const scope = brush(-257, 536, 2.6)
      for (const a of [0, 2.1, 4.2]) scope('pole', timber, Math.sin(a) * .3, .7, Math.cos(a) * .3, .04, 1.5, .04, a, .4)
      scope('pole', '#c79a45', 0, 1.65, 0, .13, 1.7, .13, 0, .85)
      scope('pole', '#e0b85c', 0, 2.2, .63, .18, .3, .18, 0, .85)
      sign(brush, -252, 552, 0, 3.8)
      bench(brush, -255, 547, .6)
      lamp(brush(-256, 549.3), 3.2)
      paling(brush, [-272, 533], [-254, 531], cream)
    },
    far(draw, ground) {
      const y = ground(observatory), { x, z, r, wall } = observatory
      for (let i = 0; i < 4; i++) draw.box(x, y + wall / 2 - .3, z, r * 1.72, wall + .6, r * .84, i * Math.PI / 4, '#eef0ea')
      sketchHouse(draw, x - 6.6, y, z, 5.4, 2.7, 4.2, 0, '#eef0ea', '#2f3f6a', 1.2)
    },
  },
  {
    ...castle, room: 19,
    bodies: [
      ...towers.map(([dx, dz]) => ({ x: castle.x + dx, z: castle.z + dz, w: 0, d: 0, r: 2.6, solid: true })),
      ...walls.map(o => ({ x: castle.x + o.x, z: castle.z + o.z, w: o.along ? 1.1 : .2, d: o.along ? .2 : 1.1, r: .45, long: true })), { x: castle.x, z: castle.z - 2, w: 0, d: 0, r: 1.3 },
    ],
    near(brush) {
      const tones = ['#9a9184', '#8a8276', '#a69c8d', '#7f786d']
      towers.forEach(([dx, dz, h], t) => {
        const draw = brush(castle.x + dx, castle.z + dz)
        for (let y = -.6, k = 0; y < h; y += .85, k++) draw('pole', tones[(k + t) % 4]!, .04 * Math.sin(k * 3), y + .42, .04 * Math.cos(k * 5), 2.45 - .02 * k, .87, 2.45 - .02 * k, k * .4)
        for (let i = 0; i < 9; i++) if (Math.sin(i * 2.7 + t * 2) > -.35 || h > 9) {
          const a = i * Math.PI * 2 / 9
          draw('slab', tones[i % 4]!, Math.sin(a) * 2.15, h + .75, Math.cos(a) * 2.15, .95, .95 + .3 * Math.sin(i * 5), .62, a)
        }
        for (const y of [2.6, 5.6]) if (y < h - 1) for (const a of [.6, 2.7, 4.6]) draw('box', '#2b2a2c', Math.sin(a) * 2.42, y, Math.cos(a) * 2.42, .22, 1.1, .12, a)
        for (let i = 0; i < 7; i++) draw('aspen', i % 2 ? '#5f8c41' : '#4a7a3f', Math.sin(1 + i * .28 + t) * 2.45, .4 + i * .55 * Math.min(1, h / 6), Math.cos(1 + i * .28 + t) * 2.45, .5, .45, .3, i)
      })
      walls.forEach(({ x, z, along, h }, k) => {
        const draw = brush(castle.x + x, castle.z + z, along ? 0 : quarter)
        for (let y = -.5, i = 0; y < h; y += .72, i++) for (const u of [-.56, .56])
          draw('slab', tones[(i * 3 + k + (u > 0 ? 1 : 0)) % 4]!, u + (i % 2 ? .22 : -.1), y + .36, 0, 1.18, .78, 1.15 - .06 * (i % 3))
      })
      for (const [x, z, s] of [[4, -11.4, 1], [5.4, -12.6, .7], [-13.8, 4.6, .8], [2, 11.6, .6], [-3.4, -4, .5]] as const) brush(castle.x + x, castle.z + z, x)('slab', tones[1]!, 0, .25 * s, 0, 1.4 * s, .9 * s, 1 * s, 0, .3, .2)
      // The well, still with water. A tattered banner on the tallest tower.
      const well = brush(castle.x, castle.z - 2)
      for (let i = 0; i < 9; i++) well('slab', tones[i % 4]!, Math.sin(i * .698) * 1.1, .4, Math.cos(i * .698) * 1.1, .72, .95, .42, i * .698)
      well('pole', '#3f8fa8', 0, .35, 0, .85, .05, .85)
      for (const side of [-1.1, 1.1]) well('box', timber, side, 1.5, 0, .14, 2.2, .14)
      well('box', timber, 0, 2.6, 0, 2.5, .13, .13)
      const flag = brush(castle.x - 11, castle.z - 9)
      flag('pole', timber, 0, 12, 0, .06, 5, .06)
      for (let i = 0; i < 5; i++) flag('box', i % 2 ? '#a43e36' : '#b8503f', .3 + i * .42, 13.7 - .06 * i, .1 * Math.sin(i * 1.4), .44, 1.3 - i * .12, .03)
    },
    far(draw, ground) {
      for (const [dx, dz, h] of towers) {
        const x = castle.x + dx, z = castle.z + dz, y = ground({ x, z })
        for (const turn of [0, Math.PI / 4]) draw.box(x, y + h / 2, z, 4.1, h + 1, 4.1, turn, '#948b7f')
      }
      for (const o of walls) { const x = castle.x + o.x, z = castle.z + o.z; draw.box(x, ground({ x, z }) + o.h / 2, z, o.along ? 2.4 : 1.1, o.h + .6, o.along ? 1.1 : 2.4, 0, '#8a8276') }
    },
  },
  {
    ...giant, room: 13,
    bodies: [{ ...giant, w: 0, d: 0, r: 2.7, solid: true }, { x: -326, z: 330, w: 0, d: 1.3, r: .15 }],
    near(brush) {
      const draw = brush(giant.x, giant.z), bark = ['#7d4a34', '#8a553b', '#6f412e']
      // Forty metres of tree. Its foot is as wide as a car is long.
      for (let i = 0; i < 16; i++) draw('pole', bark[i % 3]!, .06 * Math.sin(i * 2), i * 2.1 + .6, .06 * Math.cos(i * 3), 2.15 * (1 - i * .052), 2.16, 2.15 * (1 - i * .052), i * .5)
      for (let i = 0; i < 11; i++) {
        const a = i * .571
        draw('box', bark[i % 3]!, Math.sin(a) * 2.1, 1.1, Math.cos(a) * 2.1, .7, 3.6, .9, a, -.3)
      }
      for (let i = 0; i < 9; i++) {
        const y = 14 + i * 2.7, r = 6.6 * (1 - i * .088)
        draw('fir', ['#2c6058', '#34706a', '#2a5550'][i % 3]!, .3 * Math.sin(i * 2), y + 1.4, .3 * Math.cos(i * 3), r, 5.2, r, i * .7)
        for (let k = 0; k < 3; k++) { const a = k * 2.1 + i * .8; draw('fir', i % 2 ? '#3a7a66' : '#2f665c', Math.sin(a) * r * .62, y, Math.cos(a) * r * .62, r * .5, 2.6, r * .5, a, .22 * Math.cos(a), -.22 * Math.sin(a)) }
      }
      draw('fir', '#3a7a66', 0, 39.4, 0, 1.6, 4.4, 1.6)
      for (let i = 0; i < 12; i++) if (i !== 3 && i !== 4) {
        const a = i * Math.PI / 6, b = a + Math.PI / 6
        paling(brush, [giant.x + 6.4 * Math.sin(a), giant.z + 6.4 * Math.cos(a)], [giant.x + 6.4 * Math.sin(b), giant.z + 6.4 * Math.cos(b)], timber)
      }
      sign(brush, -326, 330, quarter, 3.2)
      bench(brush, giant.x + 5, giant.z - 7.4, .4 + Math.PI)
    },
    far(draw, ground) {
      const { x, z } = giant, y = ground(giant)
      draw.box(x, y + 8, z, 3, 18, 3, .4, '#7d4a34')
      for (let i = 0; i < 6; i++) draw.cone(x, y + 13 + i * 4, z, 6.8 * (1 - i * .13), 8.6, i, ['#2c6058', '#34706a', '#2a5550'][i % 3]!, 7)
    },
  },
  {
    ...treehouse, room: 9,
    bodies: trunks.map(([dx, dz]) => ({ x: treehouse.x + dx, z: treehouse.z + dz, w: 0, d: 0, r: .75 })).concat({ x: treehouse.x - 6.4, z: treehouse.z + 1, w: 0, d: 0, r: .55 }),
    near(brush) {
      const draw = brush(treehouse.x, treehouse.z), bark = '#6b4632', green = ['#3f7a4a', '#4f8a4c', '#35684a']
      for (const [x, z, s] of [...trunks, [-6.4, 1, .75]] as const) {
        draw('pole', bark, x, 5, z, .62 * s, 11, .62 * s)
        for (let i = 0; i < 8; i++) draw('aspen', green[i % 3]!, x + 2 * s * Math.sin(i * 2.4), 10.4 + (i % 3) * 1.1, z + 2 * s * Math.cos(i * 2.4), 2 * s, 1.5 * s, 2 * s, i)
      }
      // The cabin sits between two trunks; a rope bridge leads to the lookout on the third.
      draw('box', plank, 0, 4.4, 0, 6.6, .18, 4.6)
      for (const [x, z] of trunks) draw('box', timber, x * .7, 3.6, z * .7, .2, 2, .2, 0, 0, x * .16)
      const house = brush(treehouse.x + .4, treehouse.z, 0, true)
      house('box', '#a8683f', 0, 5.7, -.2, 3.8, 2.5, 3)
      house('gable', '#a8683f', 0, 6.9, -.2, 3.8, 1.3, 3)
      for (const side of [-1, 1]) house('box', '#c9573c', 0, 7.5, -.2 + side * .95, 4.6, .13, 2.3, 0, side * .7)
      house('box', '#4c7a6a', 0, 5.4, 1.34, .9, 1.9, .06)
      pane(house, -1.2, 5.9, 1.31, .7, .7, false)
      pane(house, 1.2, 5.9, 1.31, .7, .7, false)
      house('glow', '#ffd98c', .75, 6.5, 1.5, .16, .24, .16)
      for (const x of [-3.2, -1.6, 1.6, 3.2]) draw('box', plank, x, 4.95, 2.2, .09, 1, .09)
      draw('box', plank, 0, 5.4, 2.2, 6.6, .08, .08)
      for (let i = 0; i < 12; i++) draw('box', plank, -3.5 - i * .24, 4.4 - .5 * Math.sin(Math.PI * i / 11), .4 + i * .05, .2, .06, 1)
      draw('box', plank, -6.4, 4.4, 1, 2.2, .16, 2.2)
      for (let i = 0; i < 9; i++) draw('box', timber, 1.9, .3 + i * .48, 2.5, .8, .07, .07)
      for (const x of [1.5, 2.3]) draw('box', timber, x, 2.3, 2.5, .07, 4.4, .07)
      // A tyre swing.
      draw('box', '#cbb489', -1.6, 3, 1.9, .03, 2.8, .03)
      draw('pole', '#23272a', -1.6, 1.35, 1.9, .42, .2, .42, 0, quarter)
    },
    far(draw, ground) {
      const { x, z } = treehouse, y = ground(treehouse)
      for (const [dx, dz, s] of [...trunks, [-6.4, 1, .75]] as const) {
        draw.box(x + dx, y + 5, z + dz, 1.1 * s, 11, 1.1 * s, 0, '#6b4632')
        draw.crown(x + dx, y + 8.6, z + dz, 3.6 * s, 5, dx, '#3f7a4a')
      }
      sketchHouse(draw, x + .4, y + 4.9, z - .2, 3.8, 2.2, 3, 0, '#a8683f', '#c9573c', 1.4)
    },
  },
  {
    ...mine, room: 14,
    bodies: [
      ...[-2.2, 2.2].flatMap(a => [-2.2, 2.2].map(b => ({ x: mine.x + a, z: mine.z + b, w: 0, d: 0, r: .3 }))), { x: mine.x, z: mine.z + 9.4, w: 3.4, d: 2.2, r: .3, solid: true },
      { x: -353, z: 584.4, w: 0, d: 0, r: .25 }, { x: -353, z: 591.6, w: 0, d: 0, r: .25 }, { x: mine.x - 7, z: mine.z + 1, w: 0, d: 0, r: 2 }, { x: -357, z: 588, w: .8, d: .3, r: .4 },
    ],
    near(brush) {
      const draw = brush(mine.x, mine.z), { hub } = mine, rust = '#8a4f35'
      // Head frame over the shaft.
      for (const a of [-1, 1]) for (const b of [-1, 1]) draw('box', timber, a * 1.65, hub / 2, b * 1.65, .3, hub + .4, .3, 0, b * -.1, a * .1)
      for (let i = 0; i < 3; i++) { const y = 1.6 + i * 2.7, w = 2.15 - y * .11; for (const side of [-1, 1]) { draw('box', plank, 0, y, side * w, 2 * w, .18, .14); draw('box', plank, side * w, y, 0, .14, .18, 2 * w) } }
      draw('box', timber, 0, hub, 0, 2.6, .3, 2.6)
      draw('box', '#2b2623', 0, .05, 0, 3, .3, 3)
      draw('box', iron, 0, hub / 2, 0, .04, hub, .04)
      gabled(brush(mine.x, mine.z + 9.4), 7.2, 3, 5, '#8c6a4e', rust, '#5f4634', 1.5)
      for (const x of [-1.8, 1.8]) pane(draw, x, 1.7, 6.86, .9, .9, false)
      // Rails with a loaded cart, out through the gate.
      for (let i = 0; i < 17; i++) draw('box', '#5f4634', 2.4 + i * .72, .06, 0, .24, .12, 1.5)
      for (const side of [-.45, .45]) draw('box', rust, 8.3, .18, side, 12.4, .12, .08)
      const cart = brush(-357, 588)
      for (const side of [-1, 1]) { cart('box', '#5d676b', 0, .85, side * .55, 1.7, .8, .08, 0, side * .16); cart('box', '#5d676b', side * .86, .85, 0, .08, .8, 1.1, 0, 0, side * -.16) }
      cart('box', iron, 0, .42, 0, 1.5, .12, .9)
      for (const x of [-.5, .5]) for (const side of [-.45, .45]) cart('pole', iron, x, .32, side, .2, .08, .2, 0, quarter)
      for (let i = 0; i < 8; i++) cart('crag', i % 3 ? '#4a4d52' : '#c79a45', -.6 + (i % 4) * .4, 1.25 + .1 * Math.sin(i), i < 4 ? -.2 : .2, .42, .36, .4, i)
      const gate = brush(-353, 588)
      for (const z of [-3.6, 3.6]) gate('box', timber, 0, 1.9, z, .34, 4.2, .34)
      gate('box', timber, 0, 3.55, 0, .8, .9, 7.6)
      gate('glow', '#ffd98c', .5, 2.8, 2.9, .2, .3, .2)
      for (let i = 0; i < 16; i++) brush(mine.x - 7 + 1.6 * Math.sin(i * 2.4), mine.z + 1 + 1.6 * Math.cos(i * 2.4), i)('crag', i % 4 ? '#55585c' : '#6f6a63', 0, .3 + .9 * ((i * .618) % 1), 0, 1.3, 1, 1.2)
      for (const [x, z] of [[4.6, 8], [5.4, 8.6]] as const) barrel(resting(brush, mine.x + x, mine.z + z), 0, .47, 0)
    },
    far(draw, ground) {
      const { x, z, hub } = mine, y = ground(mine)
      for (const a of [-1, 1]) for (const b of [-1, 1]) draw.rod([x + a * 2.2, y, z + b * 2.2], [x + a * 1.2, y + hub, z + b * 1.2], .4, timber)
      draw.box(x, y + hub, z, 2.8, .4, 2.8, 0, timber)
      sketchHouse(draw, x, y, z + 9.4, 7.2, 3, 5, 0, '#8c6a4e', '#8a4f35', 1.5)
    },
  },
  {
    ...wreck, room: 9,
    bodies: [{ x: wreck.x, z: wreck.z, w: 5.4, d: .9, r: .6 }],
    near(brush) {
      // She ran aground long ago: half her ribs are bare and the lake comes and goes inside.
      const draw = brush(wreck.x, wreck.z, .22, true, .5), wood = ['#6b5442', '#5c4838', '#7a6250']
      for (let i = 0; i < 12; i++) {
        const u = -6 + i * 1.1, wide = 2.1 * Math.sin(Math.PI * (i + 1.6) / 14.5) ** .7
        for (const side of [-1, 1]) {
          const tall = side > 0 && i > 5 ? 1.6 : 2.9 - .2 * Math.abs(i - 6)
          draw('box', wood[i % 3]!, u, tall / 2 - .5, side * wide + .5, .2, tall + .3, .24, 0, side * .32)
          if (side < 0 || i < 6) for (let k = 0; k < 4; k++) if (Math.sin(i * 3 + k * 5) > -.72) draw('box', wood[(i + k) % 3]!, u + .5, -.1 + k * .55, side * (wide + k * .16) + .5, 1.16, .5, .1, 0, side * .3)
        }
        draw('box', wood[2]!, u, -.55, .5, 1.15, .3, .5)
      }
      for (const u of [-3.6, -2.5, -1.4]) draw('box', '#8a7058', u, 1, .5, 1, .1, 3.2)
      draw('pole', wood[1]!, .6, 3, .4, .15, 7.4, .15, 0, .16, .5)
      draw('box', '#d8ccb0', -1.2, 4.6, .9, .05, 1.6, 1.8, 0, .2, .5)
      const chest = resting(brush, wreck.x + 4.4, wreck.z + 5, .7)
      chest('box', '#8a5a33', 0, .22, 0, .9, .5, .6)
      chest('pole', '#8a5a33', 0, .5, -.06, .3, .9, .3, 0, 0, quarter)
      for (const x of [-.35, 0, .35]) chest('box', '#c79a45', x, .32, .01, .07, .56, .64)
      for (let i = 0; i < 6; i++) chest('bud', '#e8c25a', .5 + .2 * Math.sin(i * 3), .1, .5 + .15 * Math.cos(i * 2), .06, .03, .06)
      for (let i = 0; i < 5; i++) brush(wreck.x - 6 + i * 3, wreck.z + 3.4 + Math.sin(i * 3), i)('box', wood[i % 3]!, 0, .06, 0, 1.7, .1, .3, i, 0, .08)
    },
    far(draw) {
      const { x, z } = wreck
      draw.box(x, 1, z, 12, 2.6, 3.4, .22, '#6b5442')
      draw.rod([x + .6, .6, z], [x - 2.4, 6.6, z + .6], .3, '#5c4838')
    },
  },
  {
    ...beach, room: 10,
    bodies: [...umbrellas.map(([dx, dz]) => ({ x: beach.x + dx, z: beach.z + dz, w: 0, d: 0, r: .12 })), { x: beach.x + 3, z: -20, w: .8, d: .8, r: .2 }, { x: beach.x - 22, z: -14, w: 1.2, d: .8, r: .2 }, ...[-4.6, 4.6].map(d => ({ x: beach.x + 31 + d, z: -20, w: 0, d: 0, r: .15 }))],
    near(brush) {
      umbrellas.forEach(([dx, dz, colour], i) => {
        const draw = brush(beach.x + dx, beach.z + dz, i)
        draw('pole', cream, 0, 1.15, 0, .035, 2.5, .035, 0, .1)
        draw('cone', colour, 0, 2.35, .12, 1.5, .55, 1.5, 0, .1)
        draw('cone', cream, 0, 2.56, .14, .75, .3, .75, .39, .1)
        for (const side of [-1, 1]) {
          draw('box', side > 0 ? colour : '#8fd6c2', side * .85, .05, .3, .75, .05, 1.8, side * .1)
          draw('box', cream, side * .85, .08, -.4, .6, .1, .3, side * .1)
        }
      })
      // Lifeguard's chair.
      const chair = brush(beach.x + 3, -20)
      for (const x of [-.7, .7]) for (const z of [-.6, .6]) chair('box', cream, x * 1.1, 1.3, z * 1.1, .12, 2.9, .12, 0, z * -.14, x * .14)
      chair('box', '#d9574a', 0, 2.5, 0, 1.5, .12, 1.3)
      chair('box', '#d9574a', 0, 3.1, .6, 1.5, 1.2, .1)
      for (let i = 0; i < 5; i++) chair('box', cream, 0, .4 + i * .46, .82 - i * .04, 1.3, .08, .08)
      chair('cone', '#e0a33c', 0, 4.6, 0, 1.3, .6, 1.3)
      chair('pole', cream, 0, 3.6, 0, .04, 2, .04)
      chair('pole', '#e8733c', .95, 1.5, .2, .4, .12, .4, 0, 0, quarter)
      // Ice cream on wheels.
      const cart = resting(brush, beach.x - 22, -14, .3)
      cart('box', '#8fd6c2', 0, .85, 0, 1.9, .9, 1.1)
      cart('box', cream, 0, 1.34, 0, 2.05, .1, 1.25)
      for (let i = 0; i < 5; i++) cart('box', i % 2 ? cream : '#f3a0c8', -.9 + i * .45, 2.6, 0, .45, .07, 1.7, 0, .1)
      for (const x of [-.9, .9]) cart('pole', cream, x, 1.95, 0, .035, 1.3, .035)
      for (const side of [-1, 1]) cart('pole', iron, .4, .38, side * .6, .38, .06, .38, 0, quarter)
      cart('cone', '#d9a35c', -.6, 1.75, .3, .16, .5, .16, 0, Math.PI)
      cart('leaf', '#f3a0c8', -.6, 2.08, .3, .22, .2, .22)
      // Volleyball net.
      const net = brush(beach.x + 31, -20)
      for (const x of [-4.6, 4.6]) net('pole', timber, x, 1.2, 0, .07, 2.8, .07)
      for (const y of [1.5, 1.8, 2.1, 2.4]) net('box', cream, 0, y, 0, 9.2, y > 2.3 || y < 1.6 ? .07 : .025, .025)
      for (let i = 0; i < 24; i++) net('box', cream, -4.4 + i * .383, 1.95, 0, .02, .9, .02)
      net('leaf', '#f5c04a', 1.6, .2, 2.4, .2, .2, .2)
    },
    far(draw, ground) {
      for (const [dx, dz, colour] of umbrellas) draw.cone(beach.x + dx, ground(beach) + 2.05, beach.z + dz, 1.6, .7, 0, colour)
      draw.box(beach.x + 3, 2.4, -20, 1.6, 1.4, 1.4, 0, '#d9574a')
    },
  },
  // Bosque Misterioso: mossy stone archway, wooden lagoon dock, rune monoliths & bioluminescent mushrooms.
  {
    x: -180, z: 251, room: 11,
    bodies: [
      { x: -182.6, z: 250, w: .55, d: .55, r: .2, solid: true },
      { x: -177.4, z: 250, w: .55, d: .55, r: .2, solid: true },
      { x: -191, z: 255, w: 0, d: 0, r: .7, solid: true },
      { x: -169, z: 256, w: 0, d: 0, r: .7, solid: true },
      { x: -187, z: 248, w: 0, d: 0, r: .6 },
      { x: -173, z: 249, w: 0, d: 0, r: .6 },
    ],
    near(brush) {
      const moss = '#477656', ancient = '#6c746e', rune = '#5ef2dc', violet = '#b882f2'
      // Ancient mossy stone archway framing the descent to the emerald lagoon.
      const gate = brush(-180, 250)
      for (const side of [-2.6, 2.6]) {
        gate('box', ancient, side, 1.65, 0, 1.05, 3.3, 1.05)
        gate('box', '#5b635e', side, .35, 0, 1.25, .7, 1.25)
        gate('leaf', moss, side * .92, 2.6, .42, .55, .42, .45, side)
        gate('leaf', '#3c6a4d', side * 1.04, 1.3, -.45, .48, .55, .4, side + 2)
        gate('box', rune, side, 1.75, .54, .18, .9, .05)
      }
      gate('box', ancient, 0, 3.55, 0, 6.6, .75, 1.15)
      gate('leaf', moss, -1.2, 4.02, .2, 1.3, .34, .85, 1)
      gate('leaf', '#3f6e4e', 1.4, 4.0, -.15, 1.1, .32, .8, 3)
      gate('pole', iron, 0, 3.0, 0, .035, .65, .035)
      gate('glow', rune, 0, 2.62, 0, .28, .38, .28)
      // Weathered wooden foot-dock jutting out over the calm forest lagoon.
      const dock = brush(-180, 258, 0, false, 48.28)
      for (let i = 0; i < 14; i++) dock('box', i % 2 ? '#6e523a' : '#5e4531', 0, .06, -5.2 + i * .72, 2.6, .08, .62)
      for (const sx of [-1.2, 1.2]) for (const sz of [-4.5, -1.5, 1.5, 4.2]) dock('pole', '#473425', sx, -.6, sz, .12, 1.6, .12)
      dock('pole', timber, 1.15, 1.05, 4.1, .08, 2.1, .08)
      dock('glow', rune, 1.15, 2.18, 4.1, .24, .32, .24)
      // Ancient mossy monoliths with glowing rune bands and floating forest wisps.
      for (const [mx, mz, h, yaw] of [[-191, 255, 3.4, .4], [-169, 256, 3.8, -.5], [-187, 248, 2.3, .9], [-173, 249, 2.5, -.8]] as const) {
        const mono = brush(mx, mz, yaw)
        mono('box', ancient, 0, h / 2, 0, .95, h, .75)
        mono('cone', '#5a635e', 0, h + .35, 0, .65, .75, .55, Math.PI / 4)
        mono('box', h > 3 ? rune : violet, 0, h * .58, .39, .14, h * .38, .05)
        mono('leaf', moss, -.42, .45, .35, .45, .35, .42, mx)
        mono('glow', h > 3 ? rune : violet, .65, h * .75, .55, .14, .14, .14)
      }
      // Clusters of bioluminescent giant mushrooms scattered around the mossy clearing & shoreline.
      const shrooms = [
        [-184.5, 251.5, rune, .62], [-185.4, 252.2, violet, .42], [-175.4, 251.2, rune, .58],
        [-174.6, 252.1, '#8ef5c8', .4], [-189.2, 253.8, violet, .55], [-170.8, 254.2, rune, .52],
        [-183.2, 254.8, '#8ef5c8', .46], [-176.8, 254.5, violet, .48], [-192.6, 256.4, rune, .5],
        [-167.4, 257.2, violet, .46], [-188.4, 246.8, '#8ef5c8', .44], [-171.6, 247.4, rune, .52],
      ] as const
      for (const [sx, sz, glowCol, s] of shrooms) {
        const sh = brush(sx, sz, sx + sz)
        sh('pole', '#ebe3cf', 0, s * .42, 0, s * .14, s * .84, s * .14)
        sh('cone', glowCol, 0, s * .92, 0, s * .56, s * .36, s * .56)
        sh('glow', glowCol, 0, s * .78, 0, s * .34, s * .12, s * .34)
      }
    },
    far(draw, ground) {
      const y = ground({ x: -180, z: 250 })
      draw.box(-180, y + 3.5, 250, 6.6, .8, 1.2, 0, '#6c746e')
      draw.box(-191, y + 1.7, 255, 1, 3.4, .8, .4, '#6c746e')
      draw.box(-169, y + 1.9, 256, 1, 3.8, .8, -.5, '#6c746e')
    },
  },
  // Pico del Águila (145 m): alpine summit refuge, snowy gable roof, stone cairn, prayer flags & panorama telescope.
  {
    x: -335, z: 778, room: 12,
    bodies: [
      { x: -328.5, z: 778, w: 2.8, d: 2.3, r: .3, solid: true }, // summit refuge cabin
      { x: -339.5, z: 778, w: 0, d: 0, r: 1.05, solid: true }, // summit cairn & mast
      { x: -334.5, z: 773.5, w: 2.6, d: .25, r: .2 }, // cliffside railing
      { x: -334.5, z: 774.5, w: 0, d: 0, r: .45 }, // brass summit telescope
    ],
    near(brush) {
      const snowCap = '#f1f6fa', pineWood = '#7d5436', copperRoof = '#2f5f68'
      // Refugio del Águila: timber-and-stone mountain shelter with steep snow-dusted gable roof & chimney.
      const cabin = brush(-328.5, 778, -.25)
      cabin('box', stone, 0, -.85, 0, 5.4, 3.55, 4.4)
      const w = 5.2, h = 2.7, d = 4.2, rise = 1.8
      gabled(cabin, w, h, d, pineWood, copperRoof, cream, rise)
      const panel = roofSheet(w, h, d, rise)
      // Overlap the copper slightly, leaving a narrow strip visible at each eave.
      for (const side of [-1, 1]) {
        cabin('box', snowCap, 0, panel.y + .21, side * (panel.z - .04), panel.width - .08, .15, panel.length, 0, side * panel.pitch)
      }
      cabin('box', '#4b3324', 0, 1.25, 2.16, 1.15, 2.2, .12)
      cabin('glow', '#ffd98c', 0, 2.55, 2.25, .26, .3, .24)
      for (const sx of [-1.55, 1.55]) {
        pane(cabin, sx, 1.75, 2.14, 1.1, .95, false)
        cabin('glow', '#ffdf9a', sx, 1.75, 2.08, .92, .76, .08)
      }
      cabin('box', stone, -1.6, 4.3, -.8, .75, 2.6, .75)
      cabin('box', stone, 2.85, -1.2, .4, .68, 2.56, 1.86)
      cabin('box', '#8c623d', 2.85, .5, .4, .65, .85, 1.8) // stacked firewood under eaves
      // Summit stone cairn, tall mast & fluttering colourful alpine prayer flags attached to the mast.
      const cairn = brush(-339.5, 778)
      cairn('pole', stone, 0, .45, 0, 1.15, .9, 1.15)
      cairn('pole', '#9c968c', 0, 1.1, 0, .78, .65, .78)
      cairn('pole', snowCap, 0, 1.48, 0, .55, .18, .55)
      cairn('pole', timber, 0, 3.3, 0, .09, 5.6, .09)
      cairn('glow', '#ffe3a3', 0, 6.2, 0, .26, .32, .26)
      const flags = ['#2e78b8', '#f6f2e8', '#d9483b', '#4d9a54', '#f4c21f']
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4
        cairn('box', flags[i % flags.length]!, Math.sin(a) * .58, 5.15 - (i % 2) * .25, Math.cos(a) * .58, .32, .44, .04, a, -.3)
      }
      // Cliffside viewing deck facing north across the entire valley, with brass telescope & bench.
      const deck = brush(-334.5, 775.2)
      deck('box', plank, 0, .08, 0, 5.8, .14, 3.6)
      for (const sx of [-2.6, 0, 2.6]) deck('pole', timber, sx, .62, -1.7, .09, 1.15, .09)
      deck('box', timber, 0, 1.12, -1.7, 5.4, .08, .1)
      deck('box', timber, 0, .62, -1.7, 5.4, .06, .08)
      const scope = brush(-334.5, 774.5, Math.PI)
      for (const a of [0, 2.1, 4.2]) scope('pole', timber, Math.sin(a) * .28, .65, Math.cos(a) * .28, .04, 1.4, .04, a, .38)
      scope('pole', '#c79a45', 0, 1.55, 0, .12, 1.55, .12, 0, .75)
      scope('pole', '#e0b85c', 0, 2.0, .55, .17, .28, .17, 0, .75)
      bench(brush, -333, 776.6, Math.PI)
    },
    far(draw, ground) {
      const y = ground({ x: -328.5, z: 778 })
      sketchHouse(draw, -328.5, y, 778, 5.2, 2.7, 4.2, -.25, '#7d5436', '#f1f6fa', 1.8)
      draw.box(-339.5, ground({ x: -339.5, z: 778 }) + 3.2, 778, .25, 6.2, .25, 0, '#ffe3a3')
    },
  },
]
