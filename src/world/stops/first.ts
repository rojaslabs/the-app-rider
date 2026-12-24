import { gabled, pane } from '../carpentry'
import { lagoon } from '../country'
import type { Site } from '../sites'
import { resting } from '../palette'
import { barrel, bench, canoe, cream, glass, iron, plank, quarter, stone, table, tile, timber, type Nameplate } from './parts'

// The first places of the open country: a lagoon, a pass, a winery and a few more.
const boathouse = { x: 27, z: 879 }, jetty = { x: 12, z: lagoon.z + lagoon.d }
const pass = { x: -310, z: 606 }, winery = { x: 265, z: 404 }, tower = { x: -304, z: 118 }, cabin = { x: -300, z: -13 }
const hives = { x: 183.6, z: 262 }, chapel = { x: 33, z: 452 }, circle = { x: -62, z: 526 }
const megaliths = Array.from({ length: 11 }, (_, i) => {
  const a = i / 11 * Math.PI * 2 + .3
  return { x: 6.2 * Math.sin(a), z: 6.2 * Math.cos(a), yaw: a, h: 2.3 + 1.1 * Math.abs(Math.sin(i * 2.7)), lean: .07 * Math.sin(i * 5) }
})

export const nameplates: readonly Nameplate[] = [
  { text: 'winery', base: winery, x: winery.x - 3.92, up: 3.05, z: winery.z, yaw: -quarter, w: 5.4, h: .7, paint: '#6d2f3a' },
  { text: 'boats', base: boathouse, x: boathouse.x, up: 2.42, z: boathouse.z + 2.62, yaw: 0, w: 2.9, h: .42, paint: '#2f6f8a' },
  { text: 'pass', base: { x: pass.x + 3.4, z: pass.z - 3.9 }, x: pass.x + 3.4, up: 1.55, z: pass.z - 3.9, yaw: 2.2, w: 3.4, h: .62, paint: '#7c3527' },
]

export const stops: readonly Site[] = [
  {
    ...boathouse, room: 8,
    bodies: [{ ...boathouse, w: 2.2, d: 2.2, r: .3, solid: true }, { x: jetty.x, z: jetty.z - 2.6, w: .75, d: 5.4, r: .1, long: true }, { x: jetty.x + 1.7, z: jetty.z - 5.4, w: .2, d: 1.7, r: .3 }, { x: jetty.x - 1.9, z: jetty.z - 3.4, w: .2, d: 1.7, r: .3 }],
    near(brush) {
      gabled(brush(boathouse.x, boathouse.z, quarter), 5, 2.4, 4.6, '#4f8f8c', '#59443a', cream, 1.6)
      const draw = brush(boathouse.x, boathouse.z)
      draw('box', timber, 0, 1.05, 2.53, 1.5, 2.1, .08)
      for (const x of [-1.6, 1.6]) pane(draw, x, 1.5, 2.52, .7, .8, false)
      for (const z of [-1.2, 1.2]) for (const x of [-2.32, 2.32]) pane(draw, x, 1.5, z, .8, .8, true)
      // Oars against the wall.
      for (const side of [-1, 1]) {
        draw('pole', plank, -2.5, 1.2, side * .3, .03, 2.5, .03, 0, side * .12)
        draw('box', '#d8553d', -2.5, 2.3, side * .16, .04, .6, .17, 0, side * .12)
      }
      bench(brush, boathouse.x + 4.6, boathouse.z - 1)
      // The jetty stands over the water, whatever the ground does underneath.
      const deck = brush(jetty.x, jetty.z, 0, true, lagoon.level + .42)
      for (let i = 0; i < 27; i++) deck('box', i % 3 ? plank : '#9a7048', .02 * Math.sin(i * 7), 0, 3 - i * .42, 1.7, .07, .37)
      for (let i = 0; i < 5; i++) for (const side of [-.82, .82]) deck('pole', timber, side, -.55, 2.4 - i * 2.4, .08, 1.9, .08)
      for (const side of [-.82, .82]) deck('glow', '#ffd98c', side, .56, -7.2, .16, .24, .16)
      canoe(brush(jetty.x + 1.7, jetty.z - 5.4, .1, true, lagoon.level - .12), '#c9493b')
      canoe(brush(jetty.x - 1.9, jetty.z - 3.4, -.25, true, lagoon.level - .12), '#e0a33c')
    },
    far(draw) {
      const y = lagoon.level
      draw.box(boathouse.x, y + 2.2, boathouse.z, 4.6, 2.6, 5, 0, '#4f8f8c')
      draw.box(boathouse.x, y + 4, boathouse.z, 3, 1.1, 5.6, 0, '#59443a')
      draw.box(jetty.x, y + .4, jetty.z - 2.5, 1.7, .1, 11, 0, plank)
    },
  },
  {
    ...pass, room: 9,
    bodies: [{ x: pass.x - 1.5, z: pass.z + 1.5, w: 0, d: 0, r: 1.1 }, { x: pass.x + 3.4, z: pass.z - 3.9, w: 0, d: 0, r: .3 }],
    near(brush) {
      const cairn = brush(pass.x - 1.5, pass.z + 1.5)
      for (let i = 0; i < 9; i++) for (let k = 0; k < Math.max(1, 5 - i); k++) {
        const a = k * 1.3 + i * 2.1, out = Math.max(0, .62 - i * .1)
        cairn('leaf', ['#8f897f', '#a39a8c', '#77716a'][(i + k) % 3]!, Math.sin(a) * out, .15 + i * .27, Math.cos(a) * out, .42 - i * .028, .22, .38 - i * .025, a, i)
      }
      // Lines of flags, faded by the wind of the pass.
      const mast = brush(pass.x, pass.z)
      for (const [x, z] of [[-5, 4.5], [4.5, 4.8]] as const) mast('pole', timber, x, 1.5, z, .06, 4.4, .06)
      const colours = ['#3f7fb0', '#f3ecdc', '#c9493b', '#5a9a5c', '#e5b23c']
      for (let i = 1; i < 19; i++) {
        const t = i / 19, sag = 3.55 - 3.2 * t * (1 - t)
        mast('box', colours[i % 5]!, -5 + 9.5 * t, sag - .16, 4.5 + .3 * t, .36, .34, .02, 0, .25 * Math.sin(i * 1.9))
        mast('box', cream, -5 + 9.5 * t, sag + .02, 4.5 + .3 * t, .54, .015, .015)
      }
      bench(brush, pass.x + 2.4, pass.z + 1.6)
      const board = brush(pass.x + 3.4, pass.z - 3.9, 2.2)
      for (const x of [-1.2, 1.2]) board('pole', timber, x, .9, -.05, .09, 2.4, .09)
      board('box', timber, 0, 1.55, -.05, 3.6, .8, .08)
    },
  },
  {
    ...winery, room: 13,
    bodies: [{ ...winery, w: 3.5, d: 5.8, r: .4, solid: true }, { x: winery.x - 6.2, z: winery.z + 4.4, w: .5, d: 1.3, r: .2 }],
    near(brush) {
      gabled(brush(winery.x, winery.z, quarter), 12, 3.6, 7.6, '#ead9b8', tile, '#8a6a4c', 2.4)
      const draw = brush(winery.x, winery.z)
      // Cellar door between two arches of stone.
      draw('box', stone, -3.84, 1.35, 0, .12, 2.7, 2.7)
      for (const side of [-1, 1]) {
        draw('box', '#6d3d2c', -3.92, 1.2, side * .58, .08, 2.4, 1.1)
        draw('box', iron, -3.98, 1.5, side * .58, .03, .08, .95)
        for (const at of [3.1, 4.9]) pane(draw, -3.84, 1.9, side * at, .85, 1.1, true)
      }
      for (const z of [-3, 0, 3]) pane(draw, 3.84, 1.9, z, .9, 1.1, true)
      const stack = resting(brush, winery.x - 6.2, winery.z + 4.3)
      for (let i = 0; i < 3; i++) barrel(stack, 0, .38, -.82 + i * .82, true)
      for (let i = 0; i < 2; i++) barrel(stack, 0, 1.05, -.41 + i * .82, true)
      barrel(resting(brush, winery.x - 4.6, winery.z - 2.4), 0, .46, 0)
      // Pergola with a grapevine, a table under it.
      for (const x of [-7.4, -4.3]) for (const z of [-8.6, -5]) draw('pole', timber, x, .9, z, .09, 3.5, .09)
      for (let i = 0; i < 6; i++) draw('box', timber, -5.85, 2.62, -8.7 + i * .76, 3.7, .09, .09)
      for (let i = 0; i < 22; i++) draw('aspen', i % 4 ? '#6d9242' : '#8a6a9c', -7.4 + 3.1 * ((i * .618) % 1), 2.72 + .1 * Math.sin(i), -8.7 + 3.8 * ((i * .37) % 1), .42, .22, .42, i)
      table(brush, winery.x - 5.85, winery.z - 6.8)
    },
    far(draw) {
      const y = 16.4
      draw.box(winery.x, y + 1.7, winery.z, 7.6, 3.8, 12, 0, '#ead9b8')
      draw.box(winery.x, y + 4.3, winery.z, 5, 1.6, 12.6, 0, tile)
    },
  },
  {
    ...tower, room: 6,
    bodies: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: tower.x + a! * 1.9, z: tower.z + b! * 1.9, w: 0, d: 0, r: .22 })),
    near(brush) {
      const draw = brush(tower.x, tower.z), top = 15.4, wide = (y: number) => 1.95 - .055 * y
      for (const a of [-1, 1]) for (const b of [-1, 1])
        draw('box', timber, a * wide(top / 2 - .6), top / 2 - .6, b * wide(top / 2 - .6), .24, top + 1.4, .24, 0, b * -.055, a * .055)
      for (let i = 0; i < 5; i++) {
        const y = 1.4 + i * 2.9, w = wide(y), long = Math.hypot(2 * w, 2.9), tilt = Math.atan2(2.9, 2 * w)
        for (const side of [-1, 1]) {
          draw('box', plank, 0, y, side * w, 2 * w, .13, .1)
          draw('box', plank, side * w, y, 0, .1, .13, 2 * w)
          if (i < 4) {
            draw('box', plank, 0, y + 1.45, side * w * .97, long, .09, .07, 0, 0, i % 2 ? tilt : -tilt)
            draw('box', plank, side * w * .97, y + 1.45, 0, .07, .09, long, 0, i % 2 ? tilt : -tilt)
          }
        }
      }
      // Ladder, deck, cabin and roof.
      for (const x of [-.22, .22]) draw('box', iron, x, top / 2, 2, .05, top, .05, 0, -.06)
      for (let i = 0; i < 30; i++) draw('box', iron, 0, .4 + i * .5, 2.42 - i * .031, .44, .04, .04)
      draw('box', plank, 0, top, 0, 4.4, .16, 4.4)
      for (const side of [-1, 1]) for (const y of [.55, 1.05]) {
        draw('box', timber, 0, top + y, side * 2.12, 4.3, .08, .07)
        draw('box', timber, side * 2.12, top + y, 0, .07, .08, 4.3)
      }
      draw('box', '#8c3f2f', 0, top + .75, 0, 2.7, 1.4, 2.7)
      for (const side of [-1, 1]) {
        pane(draw, 0, top + 1.75, side * 1.3, 2.1, .8, false)
        pane(draw, side * 1.3, top + 1.75, 0, 2.1, .8, true)
        for (const b of [-1, 1]) draw('box', timber, side * 1.28, top + 1.7, b * 1.28, .16, 1.9, .16)
      }
      draw('cone', '#4b5a52', 0, top + 3.2, 0, 2.6, 1.3, 2.6, Math.PI / 8)
      draw('glow', '#ffd98c', 0, top + 2.35, 0, .3, .3, .3)
    },
    far(draw) {
      const y = 24.3
      for (const a of [-1, 1]) for (const b of [-1, 1]) draw.box(tower.x + a * 1.5, y + 7.5, tower.z + b * 1.5, .35, 15.5, .35, 0, timber)
      draw.box(tower.x, y + 15.4, tower.z, 4.4, .3, 4.4, 0, plank)
      draw.box(tower.x, y + 16.5, tower.z, 2.7, 2.2, 2.7, 0, '#8c3f2f')
      draw.cone(tower.x, y + 17.6, tower.z, 2.7, 1.5, 0, '#4b5a52')
    },
  },
  {
    ...cabin, room: 11,
    bodies: [{ ...cabin, w: 2.8, d: 2.1, r: .3, solid: true }, ...[-7, -4.6, 5.4].map(dx => ({ x: cabin.x + dx, z: cabin.z - 10.5, w: 0, d: 1.4, r: .4 }))],
    near(brush) {
      const draw = brush(cabin.x, cabin.z)
      gabled(draw, 6, 2.5, 4.6, '#8a5f3f', '#3f5a4c', '#6b4a34', 1.9)
      // Round logs over the walls.
      for (let i = 0; i < 6; i++) for (const side of [-1, 1]) draw('pole', i % 2 ? '#94683f' : '#7f5637', 0, .3 + i * .42, side * 2.32, .2, 6.5, .2, 0, 0, quarter)
      draw('box', '#c9493b', 0, 1.05, -2.56, .95, 2.1, .08)
      for (const x of [-1.9, 1.9]) pane(draw, x, 1.45, -2.52, .9, .85, false)
      draw('box', stone, 2.1, 3, .9, .7, 3.4, .7)
      draw('box', plank, 0, .1, -3.4, 6.2, .14, 1.9)
      for (const x of [-2.9, 2.9]) draw('pole', timber, x, 1.2, -4.2, .08, 2.6, .08)
      draw('box', '#3f5a4c', 0, 2.55, -3.5, 6.6, .1, 2.2, 0, .12)
      draw('glow', '#ffd98c', -.8, 2.05, -2.68, .16, .26, .16)
      for (const [dx, yaw, color] of [[-7, .12, '#2f7fa8'], [-4.6, -.1, '#e0a33c'], [5.4, .5, '#c9493b']] as const) canoe(resting(brush, cabin.x + dx, cabin.z - 10.5, yaw), color)
      bench(brush, cabin.x + 3.9, cabin.z - 6.6, Math.PI)
    },
    far(draw) {
      draw.box(cabin.x, 4, cabin.z, 6, 2.8, 4.6, 0, '#8a5f3f')
      draw.box(cabin.x, 5.9, cabin.z, 6.6, 1.2, 3, 0, '#3f5a4c')
    },
  },
  {
    ...hives, room: 3,
    bodies: Array.from({ length: 7 }, (_, i) => ({ x: hives.x + (i % 2 ? .5 : -.3), z: hives.z - 10.5 + i * 3.5, w: .15, d: .15, r: .3 })),
    near(brush) {
      this.bodies.forEach(({ x, z }, i) => {
        const draw = resting(brush, x, z, .3 * Math.sin(i * 3))
        const colour = ['#e5b23c', '#f3ecdc', '#7fb0c4', '#d98a72'][i % 4]!
        for (const dx of [-.22, .22]) draw('box', timber, dx, .12, 0, .08, .4, .5)
        for (let k = 0; k <= i % 3; k++) {
          draw('box', colour, 0, .5 + k * .34, 0, .62, .32, .62)
          draw('box', cream, 0, .67 + k * .34, 0, .65, .03, .65)
        }
        draw('box', '#8f9a9d', 0, .7 + (i % 3) * .34, 0, .72, .07, .72)
        draw('box', iron, .32, .4, 0, .03, .04, .3)
        // The odd bee going about its business.
        for (let k = 0; k < 5; k++) draw('bud', '#e8a21c', .5 + .5 * Math.sin(k * 2.3 + i), .7 + .5 * ((k * .618 + i * .3) % 1), .7 * Math.cos(k * 3.1 + i), .035, .03, .05)
      })
    },
  },
  {
    ...chapel, room: 10,
    bodies: [{ ...chapel, w: 4.2, d: 2.7, r: .3, solid: true }, { x: chapel.x + 4.6, z: chapel.z - 3.4, w: 1.2, d: 1.2, r: .2, solid: true }],
    near(brush) {
      const draw = brush(chapel.x, chapel.z)
      gabled(draw, 9, 4, 6, '#f4efe2', tile, '#d9cdb4', 2.3)
      draw('box', '#d9cdb4', 4.54, 1.55, 0, .1, 3.1, 2.1)
      draw('box', '#7c3527', 4.62, 1.3, 0, .08, 2.6, 1.5)
      draw('box', timber, 4.68, 1.3, 0, .03, 2.6, .06)
      draw('pole', '#d9cdb4', 4.55, 4.5, 0, .62, .1, .62, 0, 0, quarter)
      draw('pole', glass, 4.6, 4.5, 0, .48, .1, .48, 0, 0, quarter)
      for (const x of [-2.6, 0, 2.6]) for (const side of [-1, 1]) pane(draw, x, 2.2, side * 3.02, .55, 1.6, false)
      const bell = brush(chapel.x + 4.6, chapel.z - 3.4, 0, true)
      bell('box', stone, 0, -.3, 0, 2.7, 1.2, 2.7)
      bell('box', '#f4efe2', 0, 3.4, 0, 2.4, 6.8, 2.4)
      bell('box', '#d9cdb4', 0, 6.8, 0, 2.7, .2, 2.7)
      for (const a of [-1, 1]) for (const b of [-1, 1]) bell('box', '#f4efe2', a * .98, 7.8, b * .98, .44, 1.9, .44)
      bell('cone', '#c79a45', 0, 7.8, 0, .5, .9, .5)
      bell('box', timber, 0, 8.4, 0, 2, .12, .12)
      bell('box', '#d9cdb4', 0, 8.8, 0, 2.7, .2, 2.7)
      bell('cone', tile, 0, 9.8, 0, 1.95, 1.9, 1.95, Math.PI / 8)
      bell('box', iron, 0, 11.2, 0, .07, 1.1, .07)
      bell('box', iron, 0, 11.35, 0, .5, .07, .07)
      // Cypresses beside the door and a low wall.
      for (const z of [3.4, 5.2]) bell('fir', '#2c5a48', .8, 2.6, z + 3.4, .62, 5.4, .62)
      for (let i = 0; i < 9; i++) draw('slab', i % 2 ? '#a39a8c' : stone, -4 + i * 1.05, .3, 5.3, 1.1, .7, .55, .1 * Math.sin(i * 3))
      bench(brush, chapel.x + 6.2, chapel.z + 2.2, quarter)
    },
    far(draw) {
      const y = 22
      draw.box(chapel.x, y + 1.9, chapel.z, 9, 4.4, 6, 0, '#f4efe2')
      draw.box(chapel.x, y + 4.8, chapel.z, 9.6, 1.6, 4, 0, tile)
      draw.box(chapel.x + 4.6, y + 4.2, chapel.z - 3.4, 2.4, 9.2, 2.4, 0, '#f4efe2')
      draw.cone(chapel.x + 4.6, y + 8.8, chapel.z - 3.4, 2, 2, 0, tile)
    },
  },
  {
    ...circle, room: 9,
    bodies: megaliths.map(({ x, z }) => ({ x: circle.x + x, z: circle.z + z, w: 0, d: 0, r: .62 })),
    near(brush) {
      megaliths.forEach(({ x, z, yaw, h, lean }, i) => {
        const draw = brush(circle.x + x, circle.z + z, yaw)
        draw(i % 2 ? 'slab' : 'crag', i % 3 ? '#9a9488' : '#857f75', 0, h / 2 - .3, 0, 1.25, h + .6, .6, 0, lean, lean)
        for (let k = 0; k < 3; k++) draw('tuft', '#93b048', .7 * Math.sin(k * 2 + i), .16, .5 * Math.cos(k * 2 + i), .09, .4, .09, k)
      })
      const altar = brush(circle.x, circle.z)
      altar('slab', '#a39d92', 0, .42, 0, 2.3, .4, 1.3, .4)
      for (const side of [-.7, .7]) altar('crag', '#857f75', side * .9, .12, side * -.38, .5, .5, .8, .4)
    },
  },
]
