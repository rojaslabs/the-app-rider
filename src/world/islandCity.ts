import { island } from '../data/island'
import {
  beachArch, beachCabanas, beachCanoes, beachFire, beachKiosk, beachLamps, beachLounge, beachNet, beachNetSouth, beachSeats, beachShowers, beachTents,
  beachTowers, beachUmbrellas, bikeRacks, bins, blocks, cafes, flats, flowerCart, greenShrubs, greenTables, hydrants, lamps, lemonCart, newsstand,
  northGazebo, noticeBoards, phoneBooth, planters, plazaPergolas, playground, postboxes, potholes, roadworks, rocks, seats, southEastPark, southWestPark, stalls, trees,
  westPier,
} from './islandPlan'
import { resting, type Brush } from './palette'
import { barrel, bench, canoe, cream, glass, iron, lamp, plank, quarter, stone, table, tile, timber, type Draw } from './stops/parts'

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
    detail('pole', iron, -2.5, top + 2.6, -.6, .04, 2.4, .04)
    detail('box', iron, -2.5, top + 3.5, -.6, 1.4, .04, .04)
  } else {
    draw('box', '#555e60', 0, top + .25, 0, 9.9, .12, 9.9)
    draw('box', color, -2, top + 1, -2, 4, 1.7, 3)
    draw('box', cream, -2, top + 1.9, -2, 4.4, .2, 3.4)
    // Rooftop water tank, AC box and a sunny roof terrace pergola.
    detail('pole', '#7d8a8e', 3, top + 1.15, -2.4, .85, 1.5, .85)
    detail('cone', '#606d70', 3, top + 2.1, -2.4, .92, .45, .92)
    detail('box', '#d6d8d2', -3.6, top + .65, 2.4, 1.1, .75, .75)
    if (style % 2 === 0) {
      for (const sx of [1.2, 3.6]) for (const sz of [1.2, 3.4]) detail('pole', timber, sx, top + 1.35, sz, .08, 2.2, .08)
      for (let r = 0; r < 5; r++) detail('box', timber, 2.4, top + 2.45, 1.2 + r * .55, 2.7, .07, .08)
      detail('leaf', '#5a8e43', 1.6, top + .7, 2.8, .5, .45, .5)
      detail('bud', rose, 1.6, top + .95, 2.8, .18, .16, .18)
    }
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
  // Festive hanging banners between the wing columns and trimmed topiaries beside the steps.
  for (const side of [-1, 1]) {
    for (const x of [8.5, 14.5]) {
      draw('box', x > 10 ? rose : copper, side * x, 6.2, 4.45, .9, 2.4, .06)
      draw('cone', gold, side * x, 4.75, 4.45, .48, .55, .06, 0, Math.PI)
    }
    draw('box', cream, side * 3.8, .42, 6.2, 1.1, .82, 1.1)
    draw('leaf', '#4d8746', side * 3.8, 1.25, 6.2, .56, .62, .56)
    draw('leaf', '#5c9a4c', side * 3.8, 1.9, 6.2, .38, .42, .38)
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

  // Beach umbrellas, towels, reclining loungers, coolers and sandcastles over the golden sand.
  beachUmbrellas.forEach(({ x, z, color }, i) => {
    const draw = resting(detail, x, z, i * 1.1)
    draw('pole', cream, 0, 1.2, 0, .04, 2.55, .04, 0, .09)
    draw('cone', color, 0, 2.42, .11, 1.62, .58, 1.62, 0, .09)
    draw('cone', cream, 0, 2.65, .13, .82, .32, .82, .39, .09)
    for (const side of [-1, 1]) {
      draw('box', side > 0 ? color : '#8fd6c2', side * .92, .05, .35, .78, .05, 1.9, side * .1)
      draw('box', cream, side * .92, .09, -.42, .62, .1, .3, side * .1)
    }
    if (i % 3 === 0) {
      // Picnic cooler beside the umbrella.
      draw('box', '#3c8fa8', -1.55, .22, .1, .52, .38, .38, .3)
      draw('box', cream, -1.55, .43, .1, .55, .07, .4, .3)
    }
    if (i % 4 === 1) {
      // A little sandcastle with a bright red bucket.
      draw('box', '#d9b574', 1.65, .16, .95, .62, .32, .62)
      for (const cx of [-.24, .24]) for (const cz of [-.24, .24]) {
        draw('pole', '#e0be80', 1.65 + cx, .34, .95 + cz, .12, .28, .12)
        draw('cone', '#d9b574', 1.65 + cx, .52, .95 + cz, .14, .14, .14)
      }
      draw('pole', '#e0533c', 2.25, .14, 1.1, .12, .22, .12)
    }
    if (i % 3 === 1) {
      // Reclining wooden beach deck chair and a bright swim ring on the sand.
      draw('box', plank, -.92, .16, .35, .66, .06, 1.55, -.1)
      draw('box', cream, -.92, .45, -.28, .66, .52, .06, -.1, .45)
      draw('pole', i % 2 ? '#ff6f61' : '#f4c045', 1.55, .11, -.65, .36, .14, .36)
    }
    if (i % 5 === 0) {
      // Surfboard or paddleboard resting flat on the golden sand.
      draw('box', i % 2 ? '#3ca3b0' : '#f06449', -1.8, .06, -1.1, .52, .06, 2.2, .45)
      draw('box', cream, -1.8, .09, -1.1, .12, .02, 2.0, .45)
    }
  })

  // Open shade sun-tents / beach canopies with cushions and bags.
  for (const [i, { x, z, color }] of beachTents.entries()) {
    const t = resting(detail, x, z, i * .7)
    for (const sx of [-1.15, 1.15]) for (const sz of [-1.15, 1.15]) t('pole', timber, sx, .95, sz, .05, 1.9, .05)
    t('cone', color, 0, 2.15, 0, 1.85, .65, 1.85, Math.PI / 4)
    t('box', '#f5eedc', 0, .05, 0, 2.1, .05, 2.1)
    t('box', '#e0533c', -.55, .14, -.45, .48, .16, .48, .2)
    t('box', '#2e8788', .55, .14, .45, .48, .16, .48, -.3)
  }

  // Beach bar chill-out pergola beside the Chiringuito with tiki torches and cushions.
  {
    const lg = resting(detail, beachLounge.x, beachLounge.z)
    for (const sx of [-2.2, 2.2]) for (const sz of [-2.2, 2.2]) {
      lg('pole', timber, sx, 1.45, sz, .1, 2.9, .1)
      lg('glow', '#ffb95c', sx * 1.12, 1.85, sz * 1.12, .14, .22, .14)
    }
    for (let k = -2; k <= 2; k++) lg('box', plank, 0, 2.92, k * .95, 4.7, .08, .12)
    lg('box', '#e8d9b8', 0, .06, 0, 4.2, .1, 4.2)
    for (const [dx, dz, tone] of [[-1.1, -1.1, '#d9574a'], [1.1, -1.1, '#2e8788'], [-1.1, 1.1, '#efac39'], [1.1, 1.1, '#7a5ca0']] as const) {
      lg('box', tone, dx, .2, dz, .85, .24, .85, dx * .3)
    }
    lg('box', plank, 0, .35, 0, 1.1, .1, 1.1)
    lg('pole', '#8fd6c2', .2, .52, -.15, .09, .24, .09)
    lg('pole', '#f3a0c8', -.22, .52, .18, .09, .24, .09)
  }

  // Second beach volleyball court on the southern sand + driftwood logs along the upper beach.
  {
    const net2 = brush(beachNetSouth.x, beachNetSouth.z, quarter)
    for (const sx of [-4.6, 4.6]) net2('pole', timber, sx, 1.35, 0, .08, 3, .08)
    for (const y of [1.55, 1.85, 2.15, 2.45]) net2('box', cream, 0, y, 0, 9.2, y > 2.35 || y < 1.65 ? .08 : .025, .025)
    for (let i = 0; i < 24; i++) net2('box', cream, -4.4 + i * .383, 2, 0, .02, .9, .02)
    for (const sx of [-4.6, 4.6]) for (const sz of [-6.5, 6.5]) net2('box', '#e9604a', sx, .04, sz, .28, .06, .28)
  }
  for (const [dx, dz, yaw] of [[156, -294, .4], [154, -206, -.35], [202, -296, .8], [198, -196, -.6]] as const) {
    resting(detail, dx, dz, yaw)('pole', '#a68c6e', 0, .16, 0, .2, 2.4, .2, 0, 0, quarter)
  }
  // Small timber beach jetty extending out into the south-central turquoise shallows.
  {
    const jet = detail(222, -236, 0, false, -.4)
    for (let i = 0; i < 16; i++) jet('box', i % 2 ? plank : '#9a7048', -5 + i * .85, .58, 0, .76, .08, 3.2)
    for (let i = 0; i < 5; i++) for (const sz of [-1.45, 1.45]) jet('pole', '#5f4a38', -4 + i * 3, .1, sz, .14, 1.9, .14)
    jet('pole', timber, 8, 1.8, -1.4, .08, 2.6, .08)
    jet('glow', '#ffe3a3', 8, 3.1, -1.4, .24, .3, .24)
    // Little moored coastal dinghy bobbing beside the jetty.
    canoe(detail(228, -231, .4, false, -.42), '#e9604a')
  }

  // Colourful striped beach changing cabanas along the upper golden sand.
  for (const { x, z, color } of beachCabanas) {
    const cab = brush(x, z, quarter)
    cab('box', plank, 0, .06, 0, 2.3, .12, 2.3)
    for (let k = -2; k <= 2; k++) {
      cab('box', k % 2 ? cream : color, k * .42, 1.15, -1.06, .42, 2.15, .08)
      cab('box', k % 2 ? color : cream, -1.06, 1.15, k * .42, .08, 2.15, .42)
      cab('box', k % 2 ? color : cream, 1.06, 1.15, k * .42, .08, 2.15, .42)
    }
    cab('box', cream, 0, 2.28, 0, 2.35, .1, 2.35)
    cab('gable', color, 0, 2.33, 0, 2.45, .85, 2.45)
    cab('box', '#f5eedc', -.55, 1.1, 1.05, .9, 2, .05, 0, 0, .06)
  }

  // Wooden beach showers beside the boardwalk.
  for (const { x, z } of beachShowers) {
    const sh = detail(x, z, quarter)
    sh('box', plank, 0, .04, 0, 1.1, .08, 1.1)
    sh('pole', timber, 0, 1.25, -.35, .07, 2.5, .07)
    sh('box', iron, 0, 2.42, -.05, .06, .06, .6)
    sh('cone', iron, 0, 2.3, .22, .16, .16, .16)
  }

  // Warm string lights along the boardwalk and colourful buoys floating past the shallows.
  for (let z = -288; z <= -212; z += 4.2) {
    const sag = .25 * Math.sin(((z + 290) % 22) / 22 * Math.PI)
    detail(145.5, z, 0, false)('glow', ['#ffc75a', '#ff8a5a', '#8fd6c2'][Math.abs(Math.round(z)) % 3]!, .4, 3.8 - sag, 0, .12, .14, .12)
  }
  for (let i = 0; i < 9; i++) {
    const bz = -290 + i * 10, bx = 235 - Math.abs(bz + 250) * .22
    const buoy = detail(bx, bz, 0, false, -.4)
    buoy('leaf', i % 2 ? '#e9604a' : '#f7f1df', 0, .14, 0, .38, .32, .38)
    buoy('pole', i % 2 ? '#f7f1df' : '#e9604a', 0, .42, 0, .04, .45, .04)
  }
  // Dune grass tufts scattered along the upper sandy transition.
  for (let z = -296; z <= -204; z += 4.5) {
    if (Math.abs(z + 250) < 7 || Math.abs(z + 213) < 5) continue
    const d = detail(140.5 + Math.sin(z * 1.7) * 2.5, z, z, false)
    for (const j of [-1, 0, 1]) d('tuft', j ? '#9fb555' : '#7b9944', j * .14, .28, 0, .09, .58, .09, j, 0, j * -.25)
  }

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

function urbanDetails(detail: Brush) {
  // Street trash bins with domed lids and tiny scattered scraps on the pavement beside them.
  const scraps = ['#f5eedc', '#e8a85c', '#9fd0d6', '#e68c7a']
  bins.forEach(({ x, z }, i) => {
    const draw = detail(x, z, i * 1.3)
    draw('pole', '#355c4f', 0, .42, 0, .27, .82, .27)
    draw('pole', iron, 0, .06, 0, .3, .1, .3)
    draw('pole', '#27463c', 0, .86, 0, .29, .14, .29)
    draw('cone', '#355c4f', 0, 1.02, 0, .28, .2, .28)
    draw('box', '#1d2629', 0, .74, .23, .22, .16, .08)
    // A crumpled cup or flyer on the ground nearby.
    if (i % 2 === 0) {
      draw('box', scraps[i % scraps.length]!, .42, .016, .28, .22, .015, .16, .6 + i)
      draw('pole', scraps[(i + 1) % scraps.length]!, -.38, .06, .34, .055, .12, .055, i, .4, 1.2)
    }
  })

  // Classic red street fire hydrants on avenue corners.
  for (const { x, z } of hydrants) {
    const draw = detail(x, z)
    draw('pole', '#c93c2e', 0, .36, 0, .15, .68, .15)
    draw('pole', '#a62f23', 0, .06, 0, .2, .12, .2)
    draw('pole', '#d6dde0', 0, .72, 0, .17, .1, .17)
    draw('cone', '#c93c2e', 0, .82, 0, .16, .14, .16)
    draw('pole', '#d6dde0', 0, .48, 0, .06, .42, .06, 0, 0, quarter)
  }

  // Neighbourhood postboxes with curved tops and mail slots.
  postboxes.forEach(({ x, z, yaw }, i) => {
    const draw = detail(x, z, yaw)
    const body = i % 2 ? '#c43e33' : '#2f658a'
    draw('box', iron, 0, .14, 0, .44, .28, .44)
    draw('box', body, 0, .72, 0, .46, .92, .42)
    draw('pole', body, 0, 1.2, 0, .21, .46, .21, 0, 0, quarter)
    draw('box', cream, 0, .92, .22, .3, .08, .03)
    draw('box', '#1f2528', 0, 1.03, .22, .26, .04, .04)
  })

  // Terracotta and stone planters bursting with colourful flowers and foliage.
  planters.forEach(({ x, z, color }, i) => {
    const draw = detail(x, z, (i % 4) * quarter)
    draw('box', i % 2 ? '#b86848' : '#b8ad9a', 0, .28, 0, .95, .56, .95)
    draw('box', cream, 0, .57, 0, 1.02, .07, 1.02)
    draw('box', '#5c4632', 0, .54, 0, .84, .06, .84)
    for (const [dx, dz] of [[-.22, -.2], [.22, -.16], [-.18, .22], [.2, .2]] as const) {
      draw('leaf', '#5a8e43', dx, .74, dz, .28, .22, .28, i + dx * 5)
      draw('bud', color, dx * .9, .92, dz * .9, .1, .1, .1)
    }
    // Fallen petals on the paving around the planter.
    for (let k = 0; k < 3; k++) {
      const a = i * 2.1 + k * 2.2
      draw('box', color, Math.sin(a) * .72, .014, Math.cos(a) * .72, .09, .012, .07, a)
    }
  })

  // Sidewalk café tables with chairs, cups and striped parasols.
  cafes.forEach(({ x, z, color }, i) => {
    const draw = detail(x, z, i * .9)
    draw('pole', iron, 0, .4, 0, .05, .8, .05)
    draw('pole', cream, 0, .82, 0, .62, .06, .62)
    draw('pole', cream, 0, 1.55, 0, .035, 1.5, .035)
    draw('cone', color, 0, 2.38, 0, 1.25, .46, 1.25)
    draw('pole', '#fff7e8', .18, .9, .12, .06, .1, .06)
    draw('pole', '#d9574a', -.2, .89, -.1, .08, .06, .08)
    for (const side of [-1, 1]) {
      draw('box', plank, side * .78, .44, 0, .42, .05, .42)
      draw('box', iron, side * .78, .22, 0, .36, .44, .36)
      draw('box', plank, side * .96, .72, 0, .05, .52, .4)
    }
  })

  // Iron bike racks with parked bicycles.
  const bikeTones = ['#d9574a', '#3ca3b0', '#e5b23c', '#7a5ca0']
  bikeRacks.forEach(({ x, z, yaw }, i) => {
    const draw = detail(x, z, yaw)
    draw('box', iron, 0, .04, 0, 2.6, .05, .62)
    for (let k = -2; k <= 2; k++) {
      draw('pole', iron, k * .56, .35, 0, .03, .64, .03)
      draw('box', iron, k * .56, .66, 0, .05, .05, .52)
    }
    // Two parked bikes standing in the rack.
    for (const [slot, tone] of [[-.82, bikeTones[i % 4]!], [.56, bikeTones[(i + 2) % 4]!]] as const) {
      draw('pole', '#2b3033', slot, .33, -.42, .32, .06, .32, 0, 0, quarter)
      draw('pole', '#2b3033', slot, .33, .42, .32, .06, .32, 0, 0, quarter)
      draw('box', tone, slot, .56, 0, .05, .06, .92, 0, .18)
      draw('box', tone, slot, .64, -.16, .05, .52, .05, 0, -.3)
      draw('box', iron, slot, .88, .3, .48, .04, .05)
      draw('box', '#5c412d', slot, .92, -.24, .14, .06, .24)
    }
  })

  // Community notice boards / newsstands with pinned flyers.
  noticeBoards.forEach(({ x, z, yaw }, i) => {
    const draw = detail(x, z, yaw)
    for (const side of [-.66, .66]) draw('pole', timber, side, 1.05, 0, .07, 2.1, .07)
    draw('box', timber, 0, 1.48, 0, 1.46, .96, .1)
    draw('box', '#d8c298', 0, 1.48, .055, 1.3, .8, .02)
    draw('box', copper, 0, 2.02, 0, 1.62, .12, .32)
    for (let k = 0; k < 5; k++) {
      draw('box', scraps[(i + k) % scraps.length]!, -.42 + (k % 3) * .42, 1.64 - Math.floor(k / 3) * .34, .072, .26, .24, .01, 0, 0, .06 * (k - 2))
    }
  })

  // Flush street details: iron manhole covers along the avenues & storm drain grates at corners (zero collision).
  const roadFloor = (x: number, z: number) => detail(x, z, 0, false)
  for (const x of [-30, 22, 74]) for (const z of [-195, -228, -268, -305]) {
    roadFloor(x + 1.4, z)('pole', '#475056', 0, .018, 0, .46, .02, .46)
    roadFloor(x + 1.4, z)('pole', '#5c666d', 0, .024, 0, .34, .016, .34)
  }
  for (const z of [-176, -250, -324]) for (const x of [-56, -4, 48, 100]) {
    roadFloor(x, z + 1.3)('pole', '#475056', 0, .018, 0, .44, .02, .44)
  }
  // Storm grates, scattered newspapers, fallen leaves and doorstep delivery bundles across every block.
  for (const [bIdx, { x, z }] of blocks.entries()) {
    for (const side of [-1, 1]) {
      for (const dz of [-24, 24]) {
        const grate = detail(x + side * 19.4, z + dz, 0, false)
        grate('box', '#3c444a', 0, .032, 0, .55, .02, .85)
        for (let s = -2; s <= 2; s++) grate('box', '#20262a', 0, .042, s * .14, .44, .012, .05)
      }
      // Newspapers, flyers and colourful ground details scattered on sidewalks.
      for (let k = 0; k < 5; k++) {
        const px = x + side * (16.2 + ((bIdx * 3 + k) % 3) * .85)
        const pz = z - 22 + k * 11 + side * 2.1
        const item = detail(px, pz, bIdx + k * 1.7, false)
        item('box', scraps[(bIdx + k) % scraps.length]!, 0, .032, 0, .28, .014, .22, k * 1.1)
      }
    }
    // Small stacked crates / milk boxes, menu chalkboards and courtyard pocket plazas inside every residential block.
    if (!(x === -4 && z === -213) && !(x === 100 && z === -213)) {
      for (const side of [-1, 1]) {
        const doorstep = detail(x + side * 15.5, z + side * 14.5, side * quarter)
        doorstep('box', '#b67e46', 0, .22, 0, .46, .42, .42)
        doorstep('box', '#c99352', .12, .56, -.05, .36, .32, .36, .25)
        doorstep('pole', '#5a8e43', -.5, .28, .1, .2, .42, .2)
        doorstep('pole', '#b86848', -.5, .14, .1, .24, .28, .24)
        // A-frame menu chalkboard outside corner shops.
        const menu = detail(x + side * 15.8, z - side * 16.5, side * quarter)
        menu('box', '#2e383d', 0, .44, -.12, .54, .82, .05, 0, .18)
        menu('box', '#2e383d', 0, .44, .12, .54, .82, .05, 0, -.18)
        menu('box', timber, 0, .84, 0, .58, .06, .08)
        // Gold-capped corner bollards protecting sidewalk corners.
        for (const dz of [-29.4, 29.4]) {
          for (const k of [0, 1, 2]) {
            const b = detail(x + side * (17.2 + k * 1.1), z + dz, 0, false)
            b('pole', iron, 0, .38, 0, .08, .76, .08)
            b('leaf', gold, 0, .78, 0, .09, .08, .09)
          }
        }
      }
      // Pocket courtyard pergola right in the middle of each residential block (4.8 m open ride-through).
      const yard = detail(x, z)
      for (const sx of [-2.5, 2.5]) for (const sz of [-2.5, 2.5]) yard('pole', timber, sx, 1.6, sz, .12, 3.2, .12)
      for (let r = -2; r <= 2; r++) {
        yard('box', timber, 0, 3.22, r * 1.15, 5.4, .1, .12)
        yard('box', timber, r * 1.15, 3.3, 0, .1, .08, 5.4)
      }
      for (let v = 0; v < 14; v++) {
        const vx = -2.2 + ((v * 1.7) % 4.4), vz = -2.2 + ((v * 2.3) % 4.4)
        yard('leaf', v % 3 ? '#5f9446' : '#e88b9c', vx, 3.4 + (v % 2) * .12, vz, .42, .22, .42, v)
      }
      yard('glow', '#ffe3a3', 0, 3.05, 0, .22, .24, .22)
      // Overhead Mediterranean laundry lines and warm evening lights strung between opposite flats.
      for (const lz of [-15, 15]) {
        const line = detail(x, z + lz)
        line('box', iron, 0, 6.2, 0, 10, .03, .03)
        const wash = ['#f6f1e4', '#e07a68', '#75b5c4', '#f2cf72', '#a884c4', '#8cc29e']
        for (let k = -4; k <= 4; k++) {
          const sag = .38 * (1 - (k / 4.5) ** 2)
          line('box', wash[(k + 4 + bIdx) % wash.length]!, k * .95, 5.8 - sag, 0, .54, .68, .04, 0, .08 * Math.sin(k + bIdx))
        }
        line('glow', '#ffd98c', -2.6, 5.95, .25, .14, .16, .14)
        line('glow', '#ffd98c', 2.6, 5.95, .25, .14, .16, .14)
      }
    }
  }

  // Plaza de los Tilos: 4 flower pergolas, garden path lanterns and an ice-cream / lemonade cart.
  for (const [i, p] of plazaPergolas.entries()) {
    const draw = detail(p.x, p.z)
    for (const sx of [-1.8, 1.8]) for (const sz of [-1.8, 1.8]) draw('pole', timber, sx, 1.5, sz, .1, 3, .1)
    for (let k = -2; k <= 2; k++) draw('box', timber, 0, 3.02, k * .85, 3.9, .09, .1)
    for (let k = 0; k < 10; k++) draw('leaf', k % 3 ? '#5f9446' : (i % 2 ? '#efb8e8' : '#f2c85b'), -1.5 + (k % 5) * .75, 3.16, k < 5 ? -.9 : .9, .45, .22, .45, k)
    draw('glow', '#ffe3a3', 0, 2.86, 0, .2, .22, .2)
  }
  for (const sx of [-18, -6, 6, 18]) for (const sz of [-28, -8, 8, 28]) {
    const post = detail(-4 + sx, -213 + sz, 0, false)
    post('pole', iron, 0, .32, 0, .06, .64, .06)
    post('glow', '#ffe2a6', 0, .66, 0, .12, .16, .12)
  }

  // Vintage red phone booth, flower cart, plaza lemonade cart and avenue newsstand.
  {
    const pb = detail(phoneBooth.x, phoneBooth.z)
    pb('box', '#c8342b', 0, 1.25, 0, .96, 2.5, .96)
    pb('pane', glass, 0, 1.35, .49, .68, 1.65, .04)
    pb('pane', glass, .49, 1.35, 0, .04, 1.65, .68)
    pb('pane', glass, -.49, 1.35, 0, .04, 1.65, .68)
    pb('box', '#a82720', 0, 2.56, 0, 1.04, .18, 1.04)
    pb('glow', '#fff2c4', 0, 2.32, 0, .35, .14, .35)
  }
  for (const [spot, roof, goods] of [
    [flowerCart, '#d9574a', ['#e9604a', '#ecbc47', '#efb8e8', '#ab77cc', '#f6f1e4']],
    [lemonCart, '#2e8788', ['#f5d04c', '#8fd6c2', '#f3a0c8', '#fff3dc', '#efac39']],
  ] as const) {
    const cart = detail(spot.x, spot.z)
    cart('box', '#f6ead0', 0, .82, 0, 2.0, .85, 1.1)
    cart('box', roof, 0, .82, .56, 1.9, .6, .04)
    for (const sx of [-.95, .95]) cart('pole', timber, sx, 1.65, 0, .05, 1.7, .05)
    for (let k = -2; k <= 2; k++) cart('box', k % 2 ? cream : roof, k * .44, 2.48, 0, .44, .07, 1.55, 0, .14)
    for (const side of [-1, 1]) cart('pole', iron, .55, .36, side * .62, .36, .06, .36, 0, quarter)
    for (let k = 0; k < 8; k++) {
      cart('pole', '#5a8e43', -.75 + (k % 4) * .48, 1.38, k < 4 ? -.22 : .24, .12, .22, .12)
      cart('bud', goods[k % goods.length]!, -.75 + (k % 4) * .48, 1.54, k < 4 ? -.22 : .24, .16, .15, .16)
    }
  }
  {
    const ns = detail(newsstand.x, newsstand.z)
    ns('box', '#275a66', 0, 1.15, 0, 2.4, 2.3, 1.6)
    ns('box', cream, 0, 1.05, .82, 2.2, .12, .45)
    for (let k = -3; k <= 3; k++) ns('box', k % 2 ? cream : '#c44842', k * .36, 2.36, .32, .36, .08, 2.1, 0, .24)
    for (let k = 0; k < 6; k++) ns('box', scraps[k % scraps.length]!, -.85 + k * .34, 1.16, .88, .24, .06, .32, .1 * k)
    ns('glow', '#ffe3a3', 0, 2.02, .75, .5, .14, .12)
  }

  // Mercado de los Colores: extra produce barrels, stacked crates and glowing evening bulbs.
  for (const z of [-231, -219, -207, -195]) {
    for (const side of [-1, 1]) barrel(detail(100 + side * 6.4, z + 2.5), 0, .47, 0)
    for (let i = -5; i <= 5; i++) {
      const sag = .24 * (1 - (i / 5.5) ** 2)
      detail(100 + i * .85, z, 0, false)('glow', ['#ffc75a', '#ff8a5a', '#8fd6c2'][Math.abs(i) % 3]!, 0, 4.55 - sag, .08, .11, .13, .11)
    }
  }

  // West shore scenic timber overlook deck with benches, lantern and moored canoes.
  {
    const pier = detail(westPier.x, westPier.z, -quarter)
    for (let i = 0; i < 12; i++) pier('box', i % 2 ? plank : '#9a7048', 0, .05, -2.5 + i * .68, 4.4, .08, .6)
    for (const sx of [-2.1, 2.1]) {
      for (const sz of [-2, 1.2, 4.6]) pier('pole', timber, sx, .55, sz, .1, 1.1, .1)
      pier('box', timber, sx, 1.02, 1.3, .08, .08, 6.8)
    }
    lamp(detail(westPier.x - 4.2, westPier.z + 2.1, -quarter), 3.6)
    bench(detail, westPier.x - 1, westPier.z - 2.4, quarter)
    canoe(resting(detail, westPier.x - 8, westPier.z - 8, -.4), '#d9574a')
    canoe(resting(detail, westPier.x - 9, westPier.z + 7, .3), '#2f7fa8')
  }
  // Rope-and-post coastal railings framing the south welcome entrance overlooking the bridge.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const rx = 22 + side * (10 + k * 4.2), rz = -167
      const post = detail(rx, rz, 0, false)
      post('pole', timber, 0, .45, 0, .09, .95, .09)
      if (k < 4) post('box', '#cbb082', side * 2.1, .76, 0, 4.2, .05, .05)
    }
    bench(detail, 22 + side * 16, -169, Math.PI)
  }

  // ── Green-zone parks, gazebos, playground, picnic blankets, shrubs & flowers across Isla Brisa ──
  // Octagonal timber gazebo on the scenic northwest grass overlook.
  {
    const g = detail(northGazebo.x, northGazebo.z)
    g('pole', plank, 0, .14, 0, 2.7, .28, 2.7)
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4
      g('pole', cream, Math.sin(a) * 2.35, 1.55, Math.cos(a) * 2.35, .1, 2.8, .1)
    }
    g('cone', copper, 0, 3.65, 0, 3.1, 1.65, 3.1)
    g('leaf', gold, 0, 4.55, 0, .32, .35, .32)
    g('glow', '#ffe3a3', 0, 2.75, 0, .3, .34, .3)
    bench(detail, northGazebo.x, northGazebo.z - 1.1, 0)
  }

  // Neighbourhood playground on the sunny northeast lawn: swingset, seesaw & colourful playhouse.
  {
    const pg = detail(playground.x, playground.z)
    // Swingset A-frame.
    for (const sx of [-2.4, 2.4]) for (const sz of [-1.1, 1.1]) {
      pg('pole', timber, sx, 1.4, sz * .55, .09, 3.0, .09, 0, sz * -.35)
    }
    pg('pole', '#d9574a', 0, 2.85, 0, .1, 5.2, .1, 0, 0, quarter)
    for (const sx of [-.95, .95]) {
      for (const off of [-.24, .24]) pg('pole', iron, sx + off, 1.7, 0, .02, 2.2, .02)
      pg('box', '#efac39', sx, .6, 0, .6, .08, .32)
    }
    // Bright seesaw beside the swings.
    pg('pole', iron, -4.4, .28, .2, .12, .56, .12)
    pg('box', '#2e8788', -4.4, .6, .2, 3.2, .1, .34, 0, 0, .16)
    pg('box', '#d9574a', -5.7, .82, .2, .36, .08, .36)
    pg('box', '#efac39', -3.1, .38, .2, .36, .08, .36)
    // Little wooden playhouse with bright roof.
    pg('box', '#f6ead0', 4.2, .95, .1, 1.9, 1.85, 1.7)
    pg('gable', '#e9604a', 4.2, 1.88, .1, 2.2, .9, 2.0)
    pg('box', '#2e8788', 4.2, .65, .97, .65, 1.2, .06)
  }

  // Two garden pergolas on the southwest and southeast green lawns.
  for (const [idx, p] of [southWestPark, southEastPark].entries()) {
    const draw = detail(p.x, p.z)
    for (const sx of [-2.2, 2.2]) for (const sz of [-2.2, 2.2]) draw('pole', timber, sx, 1.5, sz, .11, 3.0, .11)
    for (let k = -2; k <= 2; k++) draw('box', timber, 0, 3.02, k * .95, 4.8, .09, .11)
    for (let k = 0; k < 12; k++) draw('leaf', k % 3 ? '#5a8e43' : (idx ? '#ecbc47' : '#efb8e8'), -1.8 + (k % 6) * .72, 3.18, k < 6 ? -1.1 : 1.1, .45, .24, .45, k)
    draw('glow', '#ffe3a3', 0, 2.86, 0, .24, .24, .24)
    bench(detail, p.x, p.z - 1.2, 0)
  }

  // Picnic tables across all perimeter green lawns, plus colourful picnic blankets, baskets & birdhouses.
  for (const t of greenTables) table(detail, t.x, t.z, t.yaw)
  const blankets = [
    [-16, -225, '#e9604a'], [8, -200, '#2e8788'], [-14, -198, '#efac39'], [6, -226, '#7a5ca0'],
    [-34, -338, '#d9574a'], [52, -338, '#2e8788'], [-38, -162, '#efac39'], [60, -158, '#ab77cc'],
    [-98, -264, '#e9604a'], [-98, -236, '#3ca3b0'],
  ] as const
  for (const [i, [bx, bz, tone]] of blankets.entries()) {
    const b = detail(bx, bz, i * .7, false)
    b('box', tone, 0, .035, 0, 2.2, .03, 1.8)
    b('box', cream, 0, .048, 0, 1.7, .02, 1.35)
    b('box', '#b67e46', .55, .2, -.35, .48, .3, .36, .3)
    b('pole', '#e9604a', -.4, .1, .3, .14, .12, .14)
    b('pole', '#ecbc47', -.18, .1, .35, .12, .12, .12)
  }
  // Wooden birdhouses on poles inside the green lawns.
  for (const [bx, bz, color] of [[-12, -230, '#e9604a'], [4, -196, '#2e8788'], [-70, -336, '#efac39'], [94, -336, '#7a5ca0'], [-78, -160, '#e9604a'], [96, -160, '#2e8788']] as const) {
    const bh = detail(bx, bz, 0, false)
    bh('pole', timber, 0, 1.05, 0, .05, 2.1, .05)
    bh('box', cream, 0, 2.15, 0, .38, .36, .38)
    bh('gable', color, 0, 2.34, 0, .48, .26, .48)
    bh('pole', '#262b2e', 0, 2.14, .19, .07, .05, .07, 0, quarter)
  }
  // Lush flowering shrubs, wildflowers and low garden stones scattered across all green areas.
  for (const [i, { x, z, color, size }] of greenShrubs.entries()) {
    const s = detail(x, z, i * 1.1, false)
    s('leaf', i % 2 ? '#5a8e43' : '#6c9c4a', 0, size * .45, 0, size, size * .75, size, i)
    s('leaf', '#4d823e', size * .42, size * .32, size * .25, size * .65, size * .52, size * .65, i + 2)
    for (let k = 0; k < 5; k++) {
      const a = i + k * 1.25
      s('bud', color, Math.sin(a) * size * .48, size * (.62 + (k % 2) * .16), Math.cos(a) * size * .48, .13, .13, .13)
    }
    if (i % 3 === 0) s('leaf', stone, -size * .75, .14, size * .55, .36, .24, .32, i)
  }

  // ── Streets under construction: excavated holes, exposed pipes, cones, striped barricades & machinery ──
  const orange = '#f26b21', hazard = '#f4c21f', pitDark = '#171310', earth = '#6e4e34', rubble = '#4b4d4f'
  for (const [idx, site] of roadworks.entries()) {
    const draw = detail(site.x, site.z, 0, false)
    // Excavated road hole: jagged broken-asphalt rim, dark inner pit cavity and exposed utility pipes.
    draw('box', '#2e3338', 0, .016, 0, 4.55, .025, 2.05)
    draw('box', '#24201c', 0, .026, 0, 4.15, .02, 1.72)
    draw('box', pitDark, 0, .034, 0, 3.85, .016, 1.44)
    // Inner soil ledges and exposed underground pipes spanning the pit.
    draw('box', '#3d2c1e', -1.86, .038, 0, .24, .03, 1.44)
    draw('box', '#3d2c1e', 1.86, .038, 0, .24, .03, 1.44)
    draw('pole', site.kind === 'pipes' ? '#2e88c9' : '#b86442', 0, .06, -.28, .12, 3.7, .12, 0, 0, quarter)
    draw('pole', site.kind === 'pipes' ? hazard : '#7d8488', 0, .055, .3, .09, 3.7, .09, 0, 0, quarter)
    // Mound of excavated earth & broken asphalt chunks piled beside the hole.
    draw('cone', earth, -2.55, .42, -.35, .95, .84, .88)
    draw('cone', '#856244', -2.1, .28, .15, .62, .56, .58)
    for (let k = 0; k < 5; k++) draw('leaf', rubble, -1.7 + k * .78, .08, (k % 2 ? 1 : -1) * .92, .16, .1, .14, k + idx)

    // Striped orange-and-white wooden sawhorse barricades enclosing the roadworks zone.
    for (const [bx, bz, yaw] of [[-3.15, 0, quarter], [3.15, 0, quarter], [-1.35, -site.side * 1.12, 0], [1.35, -site.side * 1.12, 0]] as const) {
      const b = detail(site.x + bx, site.z + bz, yaw, false)
      for (const sx of [-.82, .82]) {
        b('box', timber, sx, .45, -.16, .07, .94, .07, 0, .22)
        b('box', timber, sx, .45, .16, .07, .94, .07, 0, -.22)
      }
      for (let s = -3; s <= 3; s++) {
        b('box', s % 2 ? cream : orange, s * .28, .78, 0, .28, .22, .05)
        b('box', s % 2 ? orange : cream, s * .28, .46, 0, .28, .15, .05)
      }
    }
    // Bright orange traffic cones with white reflective collars flanking the lane merge.
    for (const [cx, cz] of [[-4.1, -site.side * 1.1], [-3.6, 0], [-3.3, site.side * 1.05], [3.3, site.side * 1.05], [3.6, 0], [4.1, -site.side * 1.1], [0, -site.side * 1.2]] as const) {
      const c = detail(site.x + cx, site.z + cz, 0, false)
      c('box', '#262a2e', 0, .035, 0, .38, .06, .38)
      c('cone', orange, 0, .34, 0, .17, .6, .17)
      c('pole', cream, 0, .38, 0, .1, .13, .1)
    }
    // Yellow diamond roadworks warning sign facing approaching cyclists.
    const sign = detail(site.x - 4.4, site.z - site.side * .6, quarter, false)
    sign('pole', iron, 0, .75, 0, .04, 1.5, .04)
    sign('box', hazard, 0, 1.48, 0, .58, .58, .04, 0, 0, Math.PI / 4)
    sign('box', '#202428', 0, 1.48, .025, .28, .24, .01)

    // Site-specific construction props so every roadworks zone tells its own story.
    if (site.kind === 'trench') {
      // Yellow wheelbarrow and leaning shovel next to the earth mound.
      draw('box', hazard, 2.35, .42, .45, .72, .34, .48, .4)
      draw('pole', '#262a2e', 2.72, .18, .62, .18, .08, .18, .4, 0, quarter)
      draw('pole', timber, 1.95, .34, .28, .035, .75, .035, .4, 1.2)
      draw('pole', timber, -1.9, .58, -.55, .03, 1.15, .03, 0, .3, -.25)
    } else if (site.kind === 'mixer') {
      // Portable orange cement mixer drum on wheels + stacked bags of cement.
      draw('pole', iron, 2.35, .36, -.2, .05, .7, .05)
      draw('pole', orange, 2.35, .86, -.15, .36, .74, .36, .3, .65)
      draw('pole', '#262a2e', 2.05, .22, -.2, .22, .08, .22, 0, 0, quarter)
      draw('box', '#cfc3a8', 1.55, .14, .65, .56, .22, .36, .15)
      draw('box', '#dfd3b8', 1.58, .35, .64, .54, .2, .35, -.1)
    } else if (site.kind === 'repave') {
      // Timber plank gangway across the corner of the pit + compact yellow roller/compactor.
      draw('box', plank, .95, .08, 0, .9, .07, 1.9, .12)
      draw('box', hazard, 2.3, .38, .3, .62, .48, .56, -.25)
      draw('pole', iron, 2.3, .16, .62, .16, .58, .16, -.25, 0, quarter)
      draw('pole', iron, 2.3, .85, .04, .03, .82, .03, -.25, -.45)
    } else {
      // Stacked concrete culvert pipes + pallet of red bricks.
      for (const [px, py] of [[2.25, .24], [2.25, .68], [2.62, .24]] as const) {
        draw('pole', '#8c9498', px, py, .25, .22, 1.1, .22, 0, quarter)
      }
      draw('box', '#b64838', -2.35, .28, .55, .74, .52, .54, .1)
      draw('box', timber, -2.35, .05, .55, .82, .08, .62, .1)
    }
  }
  // Smaller ragged potholes & gravel patches along the construction stretches.
  for (const [i, hole] of potholes.entries()) {
    const h = detail(hole.x, hole.z, i * 1.4, false)
    h('pole', '#2d3237', 0, .012, 0, hole.r * 1.15, .016, hole.r * .95)
    h('pole', pitDark, 0, .02, 0, hole.r * .84, .016, hole.r * .7)
    h('leaf', earth, hole.r * .3, .022, -hole.r * .2, hole.r * .42, .02, hole.r * .36, i)
    h('leaf', rubble, -hole.r * .65, .03, hole.r * .35, .11, .06, .1, i + 2)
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
    tree('pole', timber, 0, h * .29, 0, h * .036, h * .62, h * .036)
    if (h >= 10.5 && i % 3 === 0) {
      // Tall coastal pine / cypress with layered emerald boughs.
      const pineTone = i % 2 ? '#2f6b49' : '#3a7a52'
      tree('cone', pineTone, 0, h * .52, 0, h * .24, h * .34, h * .24)
      tree('cone', '#38764e', 0, h * .72, 0, h * .19, h * .32, h * .19)
      tree('cone', '#458758', 0, h * .9, 0, h * .13, h * .26, h * .13)
    } else {
      const color = ['#558c44', '#64954c', '#45875c', '#749a3f', '#578c4f', '#e3958b'][i % 6]!
      tree('aspen', color, 0, h * .73, 0, h * .34, h * .42, h * .33)
      tree('leaf', color, h * .19, h * .59, 0, h * .27, h * .26, h * .27)
      if (h >= 9.5) {
        tree('leaf', '#4d8242', -h * .17, h * .64, h * .12, h * .24, h * .25, h * .24)
        tree('leaf', color, h * .06, h * .86, -h * .1, h * .22, h * .22, h * .22)
      }
    }
  }
  for (const { x, z, yaw } of rocks) {
    const rock = brush(x, z, yaw)
    rock('slab', '#998477', 0, 0, 0, 2.9, 1.45, 3.7)
    rock('slab', '#b19e88', 1.7, 0, 1, 1.6, 1.02, 1.4)
  }
  playaBrisa(brush, nearby, light)
  urbanDetails(nearby)
  // A gateway visible from the suspension bridge.
  const gate = brush(22, -151)
  for (const side of [-1, 1]) {
    gate('brick', tile, side * 6.3, 3.3, 0, .8, 6.7, .8)
    gate('glow', '#fff3b8', side * 6.3, 7, 0, .6, .6, .6)
    gate('cone', copper, side * 6.3, 7.7, 0, .75, 1, .75)
  }
  gate('box', copper, 0, 5.8, 0, 12.4, 1.9, .42)
}
