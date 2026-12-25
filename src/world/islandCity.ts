import { island } from '../data/island'
import { blocks, flats, lamps, rocks, seats, stalls, trees } from './islandPlan'
import type { Brush } from './palette'
import { bench, cream, glass, iron, lamp, quarter, stall, tile, timber, type Draw } from './stops/parts'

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
  for (let i = 0; i < 4; i++) {
    const face = brush(22, -341, i * quarter)
    face('pole', copper, 0, 18, 5.12, 3.25, .4, 3.25, 0, quarter)
    face('pole', cream, 0, 18, 5.35, 2.94, .1, 2.94, 0, quarter)
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6
      face('box', iron, Math.sin(a) * 2.45, 18 + Math.cos(a) * 2.45, 5.45, .18, .37, .1, 0, 0, -a)
    }
    face('box', iron, .72, 18.58, 5.5, .18, 2.05, .1, 0, 0, -.9)
    face('box', iron, -.51, 18.41, 5.51, .26, 1.55, .1, 0, 0, .9)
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
  for (const [y, r] of [[.55, 4], [1.65, 2.6], [2.75, 1.32]] as const) {
    draw('pole', '#b39b7d', 0, y - .34, 0, r * .6, .64, r * .6)
    draw('pole', cream, 0, y, 0, r, .3, r)
    draw('pole', '#55c7ce', 0, y + .16, 0, r - .18, .06, r - .18)
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) * Math.PI / 4
      draw('pole', '#92dfeb', r * .92 * Math.sin(a), y - .31, r * .92 * Math.cos(a), .13, y < 1 ? .54 : 1.03, .13)
    }
  }
  draw('pole', copper, 0, 3.3, 0, .22, .85, .22)
  draw('leaf', gold, 0, 4, 0, .54, .65, .54)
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
  for (const [i, o] of stalls.entries()) stall(brush(o.x, o.z, o.yaw), cloth[i % 4]!, [gold, rose, '#92b744'])
  for (const z of [-231, -219, -207, -195]) {
    const garland = brush(100, z)
    for (const side of [-1, 1]) garland('pole', timber, side * 5, 2.35, 0, .08, 4.7, .08)
    garland('box', iron, 0, 4.64, 0, 10, .045, .05)
    for (let i = -6; i <= 6; i++) garland('cone', cloth[(i + 6) % 4]!, i * .75, 4.36, 0, .29, .58, .05, 0, Math.PI)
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
  // A gateway visible from the suspension bridge.
  const gate = brush(22, -151)
  for (const side of [-1, 1]) {
    gate('brick', tile, side * 6.3, 3.3, 0, .8, 6.7, .8)
    gate('glow', '#fff3b8', side * 6.3, 7, 0, .6, .6, .6)
    gate('cone', copper, side * 6.3, 7.7, 0, .75, 1, .75)
  }
  gate('box', copper, 0, 5.8, 0, 12.4, 1.9, .42)
}
