import { island } from '../data/island'
import {
  beachArch, beachCanoes, beachFire, beachKiosk, beachLamps, beachNet, beachSeats, beachTowers, beachUmbrellas, blocks, flats, lamps, rocks, seats, stalls, trees,
} from './islandPlan'
import { resting, type Brush } from './palette'
import { bench, canoe, cream, glass, iron, lamp, plank, quarter, stone, tile, timber, type Draw } from './stops/parts'

const copper = '#277472', gold = '#efac39', rose = '#c44842', paving = '#d5bf9b'
const walls = ['#f4c56b', '#eba486', '#91c0b2', '#f0d7a9', '#7aa2b3', '#c8745d', '#729d93', '#f1ab51', '#b68480']
const cloth = [rose, copper, gold, '#467898']

// Keep the skyline in view across the lake. The smaller details share the nearby scenery batches.
function apartment(draw: Draw, detail: Draw, floors: number, style: number) {
  const color = walls[style % walls.length]!, top = 3 * floors + .8, shade = cloth[style % cloth.length]!
  draw('brick', color, 0, top / 2, 0, 10, top, 10)
  draw('box', '#817865', 0, .3, 0, 10.2, .64, 10.2)
  draw('box', cream, 0, 3.42, 0, 10.35, .28, 10.35)
  draw('box', cream, 0, top, 0, 10.54, .48, 10.54)
  if (style % 3 === 0) {
    draw('gable', style % 2 ? copper : tile, 0, top + .18, 0, 10.6, 2.6, 10.6)
    draw('brick', color, 3, top + 2, 1, .9, 3, .9)
  } else {
    draw('box', '#555e60', 0, top + .25, 0, 9.9, .12, 9.9)
    draw('box', color, -2, top + 1, -2, 4, 1.7, 3)
    draw('box', cream, -2, top + 1.9, -2, 4.4, .2, 3.4)
  }
  // Shopfronts with a recessed door, glazed bays and canvas valances.
  draw('box', timber, 0, 1.42, 5.13, 1.65, 2.86, .24)
  draw('pane', glass, 0, 1.82, 5.27, 1.28, 1.62, .07)
  for (const side of [-1, 1]) {
    draw('box', cream, side * 2.8, 1.66, 5.08, 3.32, 2.3, .18)
    draw('pane', glass, side * 2.8, 1.66, 5.2, 3.06, 2.05, .1)
    detail('box', cream, side * 2.8, 1.66, 5.28, .08, 2.12, .12)
  }
  for (let i = -5; i <= 5; i++) {
    const stripe = i % 2 ? shade : cream
    detail('box', stripe, i * .84, 3, 5.8, .84, .1, 1.68, 0, .29)
    detail('box', stripe, i * .84, 2.62, 6.58, .84, .32, .09)
  }
  for (let floor = 1; floor < floors; floor++) {
    const y = 2.08 + 3 * floor
    for (const x of [-3, 0, 3]) {
      draw('box', cream, x, y, 5.05, 1.86, 2.14, .16)
      draw('pane', glass, x, y, 5.16, 1.56, 1.88, .1)
      detail('box', cream, x, y, 5.23, .085, 1.92, .1)
      draw('pane', glass, x, y, -5.04, 1.5, 1.75, .12)
      for (const side of [-1, 1]) draw('pane', glass, side * 5.04, y, x, .12, 1.72, 1.4)
    }
    if ((style + floor) % 2) {
      draw('box', cream, 0, y - 1.13, 5.56, 8.4, .22, 1.25)
      detail('box', iron, 0, y - .25, 6.12, 8.4, .1, .1)
      for (let i = -6; i <= 6; i++) detail('box', iron, i * .68, y - .66, 6.12, .065, .8, .065)
      detail('box', tile, -2.6, y - .44, 6.2, 1.8, .34, .4)
      for (const x of [-3.2, -2.6, -2]) detail('leaf', '#6c963d', x, y - .19, 6.2, .42, .3, .32)
    }
  }
}

function clockHouse(brush: Brush) {
  const draw = brush(22, -341)
  draw('box', paving, 0, -.08, 8.5, 40, .21, 9)
  draw('box', cream, 0, .022, 9, 5.6, .018, 8)
  for (const side of [-1, 1]) {
    draw('brick', '#e4ad69', side * 12, 5, 0, 14, 10, 8)
    draw('gable', copper, side * 12, 10, 0, 14.4, 3, 8.7)
    for (const x of [7, 10, 13, 16, 18]) {
      draw('pole', cream, side * x, 4.3, 4.4, .35, 8.6, .35)
      draw('pane', glass, side * (x - 1), 5.3, 4.06, 1.18, 5, .14)
    }
    draw('box', cream, side * 12, 9, 4.4, 14.6, 1, 1.2)
  }
  draw('brick', '#cb704a', 0, 11, 0, 10, 22, 10)
  draw('box', timber, 0, 3, 5.1, 3.6, 6, .3)
  draw('box', cream, 0, 6.15, 5.22, 4.55, .34, .45)
  draw('pane', glass, 0, 5.2, 5.27, 3.16, 1.1, .1)
  for (const side of [-1, 1]) {
    draw('box', cream, side * 1.96, 3, 5.18, .32, 6, .42)
    draw('pane', glass, side * .85, 3.15, 5.27, 1.46, 2.55, .1)
    draw('box', '#965834', side * .85, .94, 5.26, 1.45, 1.32, .08)
    draw('box', gold, side * .22, 1.64, 5.35, .1, .57, .13)
    draw('box', iron, side * 3.3, 3.8, 5.22, .54, .9, .45)
    draw('glow', '#ffdf91', side * 3.3, 3.8, 5.39, .39, .68, .31)
  }
  for (const y of [8, 14, 21.8]) draw('box', cream, 0, y, 0, 10.8, .56, 10.8)
  for (const side of [-1, 1]) draw('box', cream, side * 3.55, 1, 5.15, 3.5, .56, .48)
  // Small projecting balcony above the sign for the animated clockwork bell-ringer.
  draw('box', cream, 0, 8.34, 5.95, 3.2, .22, 1.4)
  draw('box', iron, 0, 9.15, 6.58, 3.2, .08, .08)
  for (let i = -4; i <= 4; i++) draw('box', iron, i * .36, 8.78, 6.58, .055, .74, .055)
  for (const side of [-1, 1]) draw('box', iron, side * 1.56, 9.15, 5.95, .08, .08, 1.3)
  // Clock faces: the animated hands live in islandLife.ts so they keep the real time of day.
  for (let i = 0; i < 4; i++) {
    const face = brush(22, -341, i * quarter)
    face('pole', copper, 0, 18, 5.12, 3.25, .4, 3.25, 0, quarter)
    face('pole', cream, 0, 18, 5.35, 2.94, .1, 2.94, 0, quarter)
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6
      face('box', iron, Math.sin(a) * 2.45, 18 + Math.cos(a) * 2.45, 5.45, .18, .37, .1, 0, 0, -a)
    }
    for (const x of [-3, 0, 3]) face('pane', glass, x, 11, 5.08, 1.4, 4, .22)
  }
  draw('pole', '#f0c783', 0, 24, 0, 4.5, 4, 4.5)
  draw('cone', copper, 0, 29.9, 0, 6.25, 8, 6.25)
  draw('pole', gold, 0, 34.8, 0, .13, 4, .13)
  draw('leaf', gold, 0, 36.8, 0, .72, .72, .72)
}

function fountain(draw: Draw) {
  draw('pole', '#c08061', 0, .03, 0, 8, .07, 8)
  draw('pole', cream, 0, .07, 0, 7.6, .05, 7.6)
  // Animated jets, foam and underwater lights are added by islandLife.ts.
  for (const [y, r] of [[.55, 4], [1.65, 2.6], [2.75, 1.32]] as const) {
    draw('pole', '#b39b7d', 0, y - .34, 0, r * .6, .64, r * .6)
    draw('pole', cream, 0, y, 0, r, .3, r)
    draw('pole', '#55c7ce', 0, y + .16, 0, r - .18, .06, r - .18)
  }
  draw('pole', copper, 0, 3.3, 0, .22, .85, .22)
  draw('leaf', gold, 0, 4, 0, .54, .65, .54)
}

// Stall base without roof: the striped awnings live in islandLife.ts so they sway in the breeze.
function marketCounter(draw: Draw, colour: string, goods: readonly string[]) {
  for (const x of [-1.25, 1.25]) for (const z of [-.75, .75]) draw('box', timber, x, 1.1, z, .09, 2.3 + (z < 0 ? .3 : 0), .09)
  draw('box', plank, 0, .8, .3, 2.5, .08, 1)
  draw('box', colour, 0, .4, .76, 2.5, .72, .05)
  for (let i = 0; i < 12; i++) draw('leaf', goods[i % goods.length]!, -1.05 + (i % 6) * .42, .93, i < 6 ? .08 : .5, .16, .13, .16, i)
}

function playaBrisa(brush: Brush, detail: Brush, light: (x: number, y: number, z: number) => void) {
  const tones = [plank, '#9a7048', '#b58a5c', '#a3794e']
  // Timber boardwalk along the upper terrace, flush with the ground so wheels glide straight onto it.
  const walk = brush(148, -250)
  for (let z = -48, i = 0; z <= 48; z += .65, i++) {
    walk('box', tones[i % 4]!, 0, .035, z, 3.8, .07, .58)
  }
  // Two wide wooden access paths from the east promenade, plus a beach ramp descending onto the sand.
  for (const z of [-250, -213]) {
    const access = brush(138.5, z)
    for (let x = -7.2, i = 0; x <= 7.2; x += .65, i++) access('box', tones[(i + 1) % 4]!, x, .035, 0, .58, .07, 4.4)
  }
  for (let x = 150.5, i = 0; x <= 170; x += .7, i++) {
    resting(brush, x, -250)('box', tones[i % 4]!, 0, .06, 0, .64, .1, 4.2)
  }
  // Welcome archway at the main beach access (sign painted in signs.ts).
  const arch = brush(beachArch.x, beachArch.z, quarter)
  for (const side of [-4.4, 4.4]) {
    arch('box', timber, side, 2.3, 0, .38, 4.8, .38)
    arch('glow', '#ffe8a8', side, 4.95, 0, .34, .4, .34)
    arch('cone', copper, side, 5.4, 0, .44, .5, .44)
  }
  arch('box', timber, 0, 4.55, 0, 9.4, .28, .34)
  arch('box', '#1d6f76', 0, 3.9, 0, 7.6, 1.05, .28)
  for (const side of [-1, 1]) light(beachArch.x, island.level + 5, beachArch.z + side * 4.4)

  // Boardwalk lamps and benches facing the lake.
  for (const { x, z } of beachLamps) {
    lamp(brush(x, z, quarter))
    light(x + .7, island.level + 4.1, z)
  }
  for (const { x, z, yaw } of beachSeats) bench(brush, x, z, yaw)

  // Chiringuito / beach bar: timber deck, counter, drinks, string lights (swaying canopy in islandLife.ts).
  const bar = brush(beachKiosk.x, beachKiosk.z, beachKiosk.yaw)
  bar('box', plank, 0, .08, 0, 6.2, .18, 4.2)
  for (const x of [-2.8, 2.8]) for (const z of [-1.8, 1.8]) bar('pole', timber, x, 1.65, z, .11, 3.3, .11)
  bar('box', '#2e8788', 0, .58, 1.35, 5.2, 1.05, .9)
  bar('box', cream, 0, 1.14, 1.38, 5.45, .12, 1.15)
  bar('box', '#f0d7a9', 0, .6, -1.3, 5.2, 1.1, .65)
  for (let i = 0; i < 6; i++) bar('pole', [rose, gold, '#8fd6c2', '#f3a0c8'][i % 4]!, -2 + i * .8, 1.36, 1.38, .12, .32, .12)
  for (let i = 0; i < 9; i++) {
    const t = -2.4 + i * .6
    bar('glow', ['#ffc75a', '#ff8a5a', '#8fd6c2'][i % 3]!, t, 2.92 - .18 * Math.sin(i * .7), 1.85, .14, .16, .14)
  }
  light(beachKiosk.x + 2, island.level + 2.8, beachKiosk.z)

  // Colourful surfboards planted upright in the sand beside the chiringuito.
  const rack = resting(brush, 162, -235, .3)
  rack('box', timber, 0, .4, 0, .14, .9, 1.8)
  for (const [dz, color, tilt] of [[-.65, '#f06449', .12], [0, '#3ca3b0', -.08], [.65, '#f4c045', .14]] as const) {
    rack('box', color, .14, 1.2, dz, .08, 2.25, .48, 0, 0, tilt)
    rack('box', cream, .17, 1.2, dz, .03, 2.1, .11, 0, 0, tilt)
  }

  // Two lifeguard towers overlooking the beach (waving flags live in islandLife.ts).
  for (const { x, z, yaw } of beachTowers) {
    const tower = brush(x, z, yaw)
    for (const sx of [-.85, .85]) for (const sz of [-.85, .85]) {
      tower('box', cream, sx * 1.1, 1.65, sz * 1.1, .14, 3.6, .14, 0, sz * -.12, sx * .12)
    }
    tower('box', '#d9574a', 0, 3.25, 0, 1.9, .16, 1.8)
    tower('box', cream, 0, 3.8, -.82, 1.9, 1.1, .1)
    for (const side of [-.9, .9]) tower('box', cream, side, 3.7, 0, .1, .9, 1.8)
    for (let i = 0; i < 6; i++) tower('box', cream, 0, .4 + i * .5, -1.06 + i * .04, 1.35, .08, .08)
    tower('cone', '#d9574a', 0, 5.15, 0, 1.65, .75, 1.65, Math.PI / 4)
    for (const sx of [-.85, .85]) for (const sz of [-.85, .85]) tower('pole', cream, sx, 4.1, sz, .05, 1.6, .05)
    tower('pole', '#f0743a', 1.02, 2.1, .2, .45, .14, .45, 0, 0, quarter)
  }

  // Beach umbrellas, towels and pillows spread over the golden sand.
  beachUmbrellas.forEach(({ x, z, color }, i) => {
    const draw = resting(detail, x, z, i * 1.1)
    draw('pole', cream, 0, 1.2, 0, .04, 2.55, .04, 0, .09)
    draw('cone', color, 0, 2.42, .11, 1.62, .58, 1.62, 0, .09)
    draw('cone', cream, 0, 2.65, .13, .82, .32, .82, .39, .09)
    for (const side of [-1, 1]) {
      draw('box', side > 0 ? color : '#8fd6c2', side * .92, .05, .35, .78, .05, 1.9, side * .1)
      draw('box', cream, side * .92, .09, -.42, .62, .1, .3, side * .1)
    }
  })

  // Beach volleyball court: net and corner markers (kickable volleyballs live in props.ts).
  const net = brush(beachNet.x, beachNet.z, quarter)
  for (const sx of [-4.6, 4.6]) net('pole', timber, sx, 1.35, 0, .08, 3, .08)
  for (const y of [1.55, 1.85, 2.15, 2.45]) net('box', cream, 0, y, 0, 9.2, y > 2.35 || y < 1.65 ? .08 : .025, .025)
  for (let i = 0; i < 24; i++) net('box', cream, -4.4 + i * .383, 2, 0, .02, .9, .02)
  for (const sx of [-4.6, 4.6]) for (const sz of [-6.5, 6.5]) net('box', '#f5c04a', sx, .04, sz, .28, .06, .28)

  // Canoes pulled up along the gentle waterline.
  for (const c of beachCanoes) canoe(resting(detail, c.x, c.z, c.yaw), c.color)

  // Beach bonfire ring with log seats (flickering flames and evening glow live in islandLife.ts).
  const fire = resting(detail, beachFire.x, beachFire.z)
  for (let i = 0; i < 10; i++) fire('leaf', i % 2 ? stone : '#706a61', Math.sin(i * .63) * .68, .09, Math.cos(i * .63) * .68, .2, .15, .18, i)
  for (const a of [0, 1.05, 2.1]) fire('box', '#4b3324', 0, .14, 0, .12, .12, .9, a, .2)
  for (const a of [.6, 2.6, 4.6]) {
    resting(detail, beachFire.x + Math.sin(a) * 2.4, beachFire.z + Math.cos(a) * 2.4, a)('pole', timber, 0, .18, 0, .22, 1.6, .22, 0, 0, quarter)
  }
}

export function islandCity(brush: Brush, nearby: Brush, light: (x: number, y: number, z: number) => void) {
  for (const { x, z } of blocks) {
    const base = brush(x, z)
    base('box', paving, 0, -.08, 0, 40, .21, 62)
    for (const side of [-1, 1]) {
      base('box', cream, side * 19.84, .02, 0, .32, .05, 62)
      base('box', cream, 0, .02, side * 30.84, 40, .05, .32)
    }
    if (x === -4 && z === -213) {
      for (const side of [-1, 1]) for (const end of [-1, 1]) base('box', '#83a745', side * 12, .034, end * 18, 12, .04, 20)
    }
  }
  for (const { x, z, yaw, floors, style } of flats) apartment(brush(x, z, yaw), nearby(x, z, yaw), floors, style)
  clockHouse(brush)
  fountain(brush(-4, -213))
  for (const side of [-1, 1]) brush(-4 + side * 3, -184)('pole', timber, 0, 1.9, 0, .09, 3.8, .09)
  for (const { x, z, yaw } of seats) bench(brush, x, z, yaw)
  for (const [i, o] of stalls.entries()) marketCounter(brush(o.x, o.z, o.yaw), cloth[i % 4]!, [gold, rose, '#92b744'])
  // Garlands' support posts stay static; the swinging pennants live in islandLife.ts.
  for (const z of [-231, -219, -207, -195]) {
    const garland = brush(100, z)
    for (const side of [-1, 1]) garland('pole', timber, side * 5, 2.35, 0, .08, 4.7, .08)
  }
  for (const { x, z } of lamps) {
    lamp(brush(x, z))
    light(x, island.level + 4.1, z + .7)
  }
  for (const [i, { x, z, height: h }] of trees.entries()) {
    const tree = brush(x, z, i)
    tree('pole', timber, 0, h * .29, 0, h * .035, h * .62, h * .035)
    const color = ['#64954c', '#749a3f', '#499067', '#c3ba45', '#e3958b'][i % 5]!
    tree('aspen', color, 0, h * .73, 0, h * .32, h * .41, h * .31)
    tree('leaf', color, h * .19, h * .59, 0, h * .26, h * .25, h * .26)
  }
  for (const { x, z, yaw } of rocks) {
    const rock = brush(x, z, yaw)
    rock('slab', '#998477', 0, 0, 0, 2.9, 1.45, 3.7)
    rock('slab', '#b19e88', 1.7, 0, 1, 1.6, 1.02, 1.4)
  }
  playaBrisa(brush, nearby, light)
  // A gateway visible from the suspension bridge.
  const gate = brush(22, -151)
  for (const side of [-1, 1]) {
    gate('brick', tile, side * 6.3, 3.3, 0, .8, 6.7, .8)
    gate('glow', '#fff3b8', side * 6.3, 7, 0, .6, .6, .6)
    gate('cone', copper, side * 6.3, 7.7, 0, .75, 1, .75)
  }
  gate('box', copper, 0, 5.8, 0, 12.4, 1.9, .42)
}
