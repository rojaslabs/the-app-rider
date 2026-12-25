import { height } from '../relief'
import { building } from '../building'
import { gabled, pane } from '../carpentry'
import { portHomes, portStyles } from '../port'
import { resting } from '../palette'
import type { Site } from '../sites'
import type { Sketch } from '../sketch'
import { barrel, bench, cream, glass, iron, lamp, paling, plank, quarter, stall, stone, timber, type Draw, type Nameplate } from './parts'

// Puerto Viejo: coloured houses over the quay, a market, a square and a pier to ride out on.
const lake = -.4, deck = 1.3, pier = { x: 386, from: -14.5, to: -78 }

function crates(draw: Draw, x: number, z: number, n: number) {
  for (let i = 0; i < n; i++) draw('box', ['#a87c50', '#3f8fa8', '#c49a5a', '#8a5f3f'][i % 4]!, x + (i % 3) * .72 + .06 * Math.sin(i * 5), .3 + Math.floor(i / 3) * .56, z + .1 * Math.sin(i * 3), .66, .54, .62, .2 * Math.sin(i * 7))
}
// A fishing boat, its waterline at y = 0 and its bow towards +z.
function trawler(draw: Draw, hull: string, cabin: string) {
  draw('box', '#8c3f2f', 0, -.15, -.4, 2.3, .5, 6)
  for (const side of [-1, 1]) {
    draw('box', hull, side * 1.22, .55, -.5, .16, 1.15, 5.8, 0, 0, side * -.16)
    draw('box', cream, side * 1.34, 1.12, -.5, .14, .13, 5.8, 0, 0, side * -.16)
    draw('box', hull, side * .66, .72, 3.2, .16, 1.4, 2.1, side * -.58, 0, side * -.1)
    draw('box', cream, side * .7, 1.42, 3.2, .14, .13, 2.15, side * -.58)
    for (let i = 0; i < 3; i++) draw('pole', '#e8a23c', side * 1.42, .5, -2.4 + i * 1.7, .2, .16, .2, 0, 0, quarter)
  }
  draw('box', hull, 0, .55, -3.4, 2.5, 1.15, .16)
  draw('box', plank, 0, .5, -.2, 2.3, .1, 6.4)
  draw('box', cabin, 0, 1.55, -1.7, 1.6, 2, 1.8)
  draw('box', hull, 0, 2.62, -1.7, 1.9, .14, 2.2)
  pane(draw, 0, 1.95, -.78, 1.1, .6, false)
  for (const side of [-1, 1]) pane(draw, side * .82, 1.95, -1.7, 1, .55, true)
  draw('pole', timber, 0, 3.4, .5, .06, 5.8, .06)
  draw('pole', timber, 0, 3.6, 1.7, .04, 3.2, .04, 0, 1.05)
  draw('glow', '#ffd98c', 0, 2.95, -.9, .18, .2, .18)
  for (let i = 0; i < 4; i++) draw('leaf', '#4f8f7a', -.5 + i * .34, .72, 1.6 + .2 * Math.sin(i * 4), .32, .22, .4, i)
}
export const boats = [
  { x: 366, z: -33.5, yaw: quarter, hull: '#2f6f8a', cabin: cream }, { x: 377.5, z: -45, yaw: .06, hull: '#c9493b', cabin: cream },
  { x: 394.5, z: -52, yaw: Math.PI - .05, hull: '#3f7a5a', cabin: '#f2dfb6' }, { x: 412, z: -34, yaw: -quarter + .06, hull: '#e0a33c', cabin: cream },
] as const

const lamps = [[342, -5.6, 0], [362, -5.6, 0], [382.2, -5.2, 0], [410, -5.6, 0], [430, -5.6, 0], [381, 8, quarter], [391, 17.5, -quarter], [381, 34, quarter]] as const
export const portLights = [
  ...lamps.map(([x, z, yaw]) => ({ x: x + .7 * Math.sin(yaw), up: 4.2, z: z + .7 * Math.cos(yaw) })),
  ...[-30, -46, -62, -76].map((z, i) => ({ x: pier.x + (i % 2 ? 1.7 : -1.7), up: 3.4, z, level: deck })),
]

export const portPlates: readonly Nameplate[] = [
  { text: 'port', base: { x: 386, z: 40 }, x: 386, up: 5.1, z: 40.22, yaw: 0, w: 6.6, h: .95, paint: '#1f4f68' },
  { text: 'port', base: { x: 386, z: 40 }, x: 386, up: 5.1, z: 39.78, yaw: Math.PI, w: 6.6, h: .95, paint: '#1f4f68' },
  { text: 'fish', base: { x: 420, z: 27.5 }, x: 420, up: 3.45, z: 23.4, yaw: Math.PI, w: 5.6, h: .62, paint: '#2f6f8a' },
]

const crane = { x: 436, z: -21 }, warehouse = { x: 346, z: -20 }, hall = { x: 420, z: 27.5 }, square = { x: 356, z: 20 }
const goods = [['#d9574a', '#e8a23c', '#6d9242'], ['#9fb4bd', '#c7d4cf', '#7f98a5'], ['#f1bb65', '#c38b49', '#e6dcc3'], ['#8a5cc2', '#efb8e8', '#e9604a']] as const
const stalls = [[412, 12, 0], [420, 12, 0], [428, 12, 0], [410, 19, quarter]] as const

export const portStops: readonly Site[] = [
  ...portHomes.map(([x, z, yaw], i): Site => ({
    x, z, room: 6, bodies: [{ x, z, w: yaw % Math.PI ? 3.4 : 2.95, d: yaw % Math.PI ? 2.95 : 3.4, r: .36, solid: true }],
    near(brush) { building(brush, x, z, yaw, portStyles[i]!) },
    far(draw, ground) {
      const { wall, floors, finish } = portStyles[i]!, y = ground({ x, z }), top = 3.8 + (floors - 1) * 2.55, turned = yaw % Math.PI
      draw.box(x, y + top / 2 - .4, z, 6, top + .8, 7, yaw, wall)
      draw.gable(x, y + top, z, 6.8, finish === 'brick' ? .6 : 2, 7.8, yaw, finish === 'board' ? '#a43e36' : '#245269')
      // A few windows, big enough to be read across the valley.
      for (let f = 0; f < floors; f++) for (const u of [-2.1, 0, 2.1]) draw.box(x + 3.03 * Math.cos(yaw) + (turned ? u : 0), y + 1.6 + f * 2.6, z - 3.03 * Math.sin(yaw) + (turned ? 0 : u), turned ? 1 : .06, 1.3, turned ? .06 : 1, 0, glass)
    },
  })),
  {
    // The quay with its lamps, the arch at the entrance and the pier.
    x: pier.x, z: -21, room: 5,
    bodies: [
      ...lamps.map(([x, z]) => ({ x, z, w: 0, d: 0, r: .14 })), ...[-4.6, 4.6].map(dx => ({ x: 386 + dx, z: 40, w: 0, d: 0, r: .35 })),
      ...[-13, -4.6, 5, 14, 24].map(dx => ({ x: 386 + dx, z: -24.2, w: .7, d: .1, r: .25 })),
    ],
    near(brush) {
      for (const [x, z, yaw] of lamps) lamp(brush(x, z, yaw))
      const arch = brush(386, 40)
      for (const side of [-4.6, 4.6]) {
        arch('box', stone, side, .3, 0, .9, 1.4, .9)
        arch('box', '#f4efe2', side, 2.9, 0, .5, 5, .5)
        arch('glow', '#ffd98c', side, 5.75, 0, .4, .5, .4)
      }
      arch('box', '#f4efe2', 0, 5.1, 0, 9.4, 1.15, .36)
      arch('box', '#2f6f8a', 0, 5.78, 0, 10, .16, .7)
      // Granite edge, bollards and benches looking at the water.
      for (let x = 326; x <= 450; x += 3.1) if (Math.abs(x - pier.x) > 3.2) {
        const edge = brush(x, -28.4)
        edge('box', Math.sin(x) > 0 ? '#9a958a' : '#8b867c', 0, -.1, 0, 3.04, 1, .8)
        if (Math.round((x - 326) / 3.1) % 3 === 0) { edge('pole', iron, 0, .6, 0, .17, .6, .17); edge('pole', iron, 0, .92, 0, .25, .12, .25) }
      }
      for (const x of [373, 381.4, 391, 400, 410]) bench(brush, x, -24.2, Math.PI)
      const boards = brush(pier.x, 0, 0, true, 0), tones = [plank, '#9a7048', '#b58a5c', '#a0764a']
      // Each board lies right under the wheels, so that tyres and their marks stay on top of it.
      for (let z = pier.from, i = 0; z > pier.to; z -= .5, i++) boards('box', tones[(i * 7) % 4]!, .03 * Math.sin(i * 3), height({ x: pier.x, z }) - .045, z, 5.1, .1, .45)
      for (let z = -29.5, i = 0; z > pier.to; z -= 4, i++) for (const side of [-2.45, 2.45]) {
        boards('pole', '#5f4a38', side, -.9, z, .17, 4.6, .17)
        boards('box', cream, side, deck + .55, z, .1, 1.1, .1)
        if (z - 4 > pier.to) for (const y of [.55, 1]) boards('box', cream, side, deck + y, z - 2, .06, .08, 4)
        if (i % 4 === 0) boards('box', timber, 0, .85, z, 4.9, .18, .2)
      }
      portLights.slice(lamps.length).forEach(({ x, z }, i) => {
        const side = i % 2 ? 1 : -1
        boards('pole', iron, pier.x * 0 + side * 2.4, deck + 1.8, z, .06, 3.6, .06)
        boards('box', iron, side * 2.05, deck + 3.6, z, .75, .06, .06)
        boards('glow', '#ffe2a6', x - pier.x, deck + 3.42, z, .28, .28, .28)
      })
      // A small green light at the very end.
      for (let i = 0; i < 3; i++) boards('pole', i % 2 ? cream : '#3f7a5a', 0, deck + .8 + i * 1.3, pier.to - 1.4, 1 - i * .12, 1.3, 1 - i * .12)
      boards('box', '#8b867c', 0, .1, pier.to - 1.4, 3.6, 2.3, 3)
      boards('glow', '#9ff0c0', 0, deck + 4.4, pier.to - 1.4, .7, .8, .7)
      boards('cone', '#3f7a5a', 0, deck + 5.2, pier.to - 1.4, 1, .9, 1)
      for (const o of boats) trawler(brush(o.x, o.z, o.yaw, true, lake), o.hull, o.cabin)
    },
    far(draw) {
      draw.box(pier.x, deck - .1, (pier.from + pier.to) / 2, 5.1, .25, pier.from - pier.to, 0, plank)
      for (let z = -30; z > pier.to; z -= 8) for (const side of [-2.4, 2.4]) draw.box(pier.x + side, 0, z, .35, 2.6, .35, 0, '#5f4a38')
      draw.box(pier.x, deck + 2, pier.to - 1.4, 1.7, 4, 1.7, 0, '#3f7a5a')
      draw.box(388, .3, -28.4, 124, 1, .8, 0, '#8b867c')
      for (const { x, z, yaw, hull, cabin } of boats) {
        draw.box(x, .4, z, 2.6, 1.3, 7, yaw, hull)
        draw.box(x - 1.7 * Math.sin(yaw), 1.8, z - 1.7 * Math.cos(yaw), 1.7, 1.9, 1.9, yaw, cabin)
      }
    },
  },
  {
    ...crane, room: 7,
    bodies: [[-1.9, -1.9], [1.9, -1.9], [1.9, 1.9], [-1.9, 1.9]].map(([a, b]) => ({ x: crane.x + a!, z: crane.z + b!, w: 0, d: 0, r: .3 })).concat({ x: 427, z: -21, w: 1.1, d: .4, r: .2 }),
    near(brush) {
      const draw = brush(crane.x, crane.z), red = '#d9573c'
      for (const a of [-1.9, 1.9]) for (const b of [-1.9, 1.9]) draw('box', red, a, 3.6, b, .34, 7.6, .34)
      for (const y of [2.4, 5, 7.3]) for (const side of [-1.9, 1.9]) { draw('box', red, 0, y, side, 3.8, .24, .2); draw('box', red, side, y, 0, .2, .24, 3.8) }
      draw('box', '#4a5a68', 0, 7.7, 0, 4.6, .4, 4.6)
      draw('box', cream, .2, 9.2, 1, 2, 2.4, 2.2)
      pane(draw, .2, 9.6, -.12, 1.4, 1, false)
      // The jib leans out over the water.
      for (const side of [-.6, .6]) draw('box', red, side, 12.2, -5.2, .24, .26, 13.4, 0, .6)
      for (let i = 0; i < 9; i++) draw('box', red, 0, 8.9 + i * .82, -.4 - i * 1.2, 1.2, .12, .12)
      draw('box', '#4a5a68', 0, 9, 2.9, 2.2, 1.6, 1.4)
      draw('pole', iron, 0, 10.6, -10.6, .03, 10.4, .03)
      draw('box', '#3f8fa8', 0, 5, -10.6, 2.4, 1.2, 1.4, .3)
      const yard = resting(brush, 427, -21)
      crates(yard, -1, 0, 8)
      barrel(yard, 1.9, .47, .3)
      barrel(yard, 2.5, .47, -.6)
    },
    far(draw) {
      const { x, z } = crane, red = '#d9573c'
      for (const a of [-1.9, 1.9]) for (const b of [-1.9, 1.9]) draw.box(x + a, 4, z + b, .45, 8, .45, 0, red)
      draw.box(x, 8.4, z, 4.6, .5, 4.6, 0, '#4a5a68')
      draw.box(x, 10, z + 1, 2.2, 2.6, 2.4, 0, cream)
      draw.rod([x, 9.2, z], [x, 16.6, z - 11], .8, red)
    },
  },
  {
    ...warehouse, room: 8,
    bodies: [{ ...warehouse, w: 5.2, d: 3, r: .35, solid: true }, { x: 356, z: -21, w: 1, d: .4, r: .2 }],
    near(brush) {
      const draw = brush(warehouse.x, warehouse.z)
      gabled(draw, 11, 4.2, 6.6, '#a34f3c', '#4c555c', cream, 2)
      for (const x of [-2.6, 2.6]) {
        draw('box', '#2f5f68', x, 1.6, 3.34, 2.8, 3.2, .08)
        for (let i = -2; i <= 2; i++) draw('box', '#274f57', x + i * .52, 1.6, 3.4, .05, 3.2, .05)
      }
      draw('box', cream, 0, 3.6, 3.35, 9.6, .16, .1)
      crates(resting(brush, 356, -21), -.8, 0, 9)
      // Nets hung out to dry.
      const nets = brush(334, -22)
      for (let i = 0; i < 4; i++) nets('pole', timber, -3 + i * 2, 1, 0, .06, 2.2, .06)
      for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) nets('box', i % 2 ? '#4f8f7a' : '#c98f4e', -2 + i * 2, 1.85 - k * .3, .03 * Math.sin(k * 2 + i), 2.06, .035, .03)
    },
    far(draw, ground) {
      const y = ground(warehouse)
      draw.box(warehouse.x, y + 1.8, warehouse.z, 11, 4.8, 6.6, 0, '#a34f3c')
      draw.gable(warehouse.x, y + 4.2, warehouse.z, 11.6, 2, 7.4, 0, '#4c555c')
    },
  },
  {
    ...hall, room: 15,
    bodies: [
      ...[-6, 0, 6].flatMap(dx => [-3.6, 3.6].map(dz => ({ x: hall.x + dx, z: hall.z + dz, w: 0, d: 0, r: .22 }))),
      ...[-3, 3].map(dx => ({ x: hall.x + dx, z: hall.z, w: 1.9, d: .4, r: .2 })), ...stalls.map(([x, z, yaw]) => ({ x, z, w: yaw ? .8 : 1.2, d: yaw ? 1.2 : .8, r: .2 })),
    ],
    near(brush) {
      const draw = brush(hall.x, hall.z)
      // Fish market: an iron roof on slim columns with marble counters below.
      for (const x of [-6, 0, 6]) for (const z of [-3.6, 3.6]) {
        draw('pole', '#2f6f8a', x, 1.7, z, .15, 3.6, .15)
        draw('box', '#2f6f8a', x, 3.4, z, .8, .12, .8)
      }
      for (const side of [-1, 1]) for (let i = -7; i <= 7; i++) draw('box', i % 2 ? '#cfe0df' : '#2f7f8a', i * .92, 4.35, side * 2.1, .92, .1, 4.7, 0, side * .32)
      draw('box', cream, 0, 3.5, -4, 13, .5, .14)
      draw('box', cream, 0, 3.5, 4, 13, .5, .14)
      for (const x of [-3, 3]) {
        draw('box', '#e8ecea', x, .85, 0, 4, .12, 1.1)
        draw('box', '#2f6f8a', x, .4, 0, 3.7, .8, .8)
        for (let i = 0; i < 14; i++) draw('leaf', ['#9fb4bd', '#e2937f', '#7f98a5'][i % 3]!, x - 1.7 + (i % 7) * .56, .96, i < 7 ? -.25 : .25, .24, .06, .1, .4 * Math.sin(i))
        draw('glow', '#ffe2a6', x, 3, 0, .4, .1, .4)
      }
      stalls.forEach(([x, z, yaw], i) => stall(resting(brush, x, z, yaw), ['#d9574a', '#2f7f8a', '#e0a33c', '#7a5ca0'][i]!, goods[i]!))
      const line = brush(420, 19)
      for (const x of [-8, 8]) line('pole', timber, x, 2.4, 0, .07, 5, .07)
      for (let i = 1; i < 24; i++) { const t = i / 24; line('glow', ['#ffc75a', '#ff8a5a', '#8fd6c2'][i % 3]!, -8 + 16 * t, 4.7 - 4 * t * (1 - t), 0, .13, .16, .13) }
    },
    far(draw, ground) {
      const y = ground(hall)
      draw.gable(hall.x, y + 3.5, hall.z, 14, 1.6, 8.6, 0, '#2f7f8a')
      for (const x of [-6, 6]) for (const z of [-3.6, 3.6]) draw.box(hall.x + x, y + 1.7, hall.z + z, .3, 3.6, .3, 0, '#2f6f8a')
      stalls.forEach(([x, z], i) => draw.box(x, y + 1.9, z, 2.6, .9, 2.2, 0, ['#d9574a', '#2f7f8a', '#e0a33c', '#7a5ca0'][i]!))
    },
  },
  {
    ...square, room: 13,
    bodies: [{ ...square, w: 0, d: 0, r: 2.3 }, ...[[-8, -7], [8, -7], [-8, 7], [8, 7]].map(([a, b]) => ({ x: square.x + a!, z: square.z + b!, w: 0, d: 0, r: .9 }))],
    near(brush) {
      const draw = brush(square.x, square.z)
      // An old anchor over a round basin.
      draw('pole', stone, 0, .2, 0, 2.5, .8, 2.5)
      draw('pole', '#4fa3ad', 0, .63, 0, 2.15, .04, 2.15)
      draw('pole', stone, 0, .7, 0, .7, 1, .7)
      draw('box', iron, 0, 2.7, 0, .24, 3.4, .24, 0, 0, .1)
      draw('box', iron, .1, 3.9, 0, 1.7, .2, .2, 0, 0, .1)
      for (const side of [-1, 1]) { draw('box', iron, side * .62 - .14, 1.5, 0, 1.4, .24, .22, 0, 0, side * .62); draw('cone', iron, side * 1.18 - .14, 2.05, 0, .26, .6, .26) }
      for (const [a, b] of [[-8, -7], [8, -7], [-8, 7], [8, 7]] as const) {
        const tree = brush(square.x + a, square.z + b)
        tree('pole', stone, 0, .2, 0, 1, .7, 1)
        tree('pole', timber, 0, 1.6, 0, .13, 3, .13)
        for (let i = 0; i < 5; i++) tree('aspen', i % 2 ? '#7fa64a' : '#5f8c41', .8 * Math.sin(i * 2.5), 3.4 + .35 * (i % 3), .8 * Math.cos(i * 2.5), 1.15, .95, 1.15, i)
      }
      for (const [x, z, yaw] of [[0, -5.4, 0], [0, 5.4, Math.PI], [-5.4, 0, quarter], [5.4, 0, -quarter]] as const) bench(brush, square.x + x, square.z + z, yaw)
      paling(brush, [343.6, 32.5], [367, 32.5], cream)
    },
    far(draw, ground) {
      const y = ground(square)
      for (const [a, b] of [[-8, -7], [8, -7], [-8, 7], [8, 7]] as const) draw.crown(square.x + a, y + 2.2, square.z + b, 1.8, 2.6, a, '#5f8c41')
      draw.box(square.x, y + 2, square.z, .4, 4, .4, 0, iron)
    },
  },
]
export type Lit = { x: number, up: number, z: number, level?: number }
export const sketchHouse = (draw: Sketch, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, wall: string, roof: string, rise = 1.8) => {
  draw.box(x, y + h / 2 - .4, z, w, h + .8, d, yaw, wall)
  draw.gable(x, y + h, z, w + .7, rise, d + .8, yaw, roof)
}
