import { gabled, pane } from '../carpentry'
import { hedges, maze } from '../maze'
import { resting } from '../palette'
import { routes } from '../roads'
import type { Site } from '../sites'
import { bench, cream, iron, lamp, paling, plank, quarter, stone, timber, type Nameplate } from './parts'
import { sketchHouse } from './port'

// The south and the middle valley: a dinosaur, a maze, turning things for the wind, sheep and music.
const dino = { x: 142, z: 738 }, bandstand = { x: 44, z: 334 }
export const breeze = { x: 446, z: 572 }, fold = { x: 30, z: 726 }
export const pinwheels = Array.from({ length: 9 }, (_, i) => {
  const a = i * 2.4, r = 2.6 + 2.7 * Math.sqrt(i)
  return { x: breeze.x + r * Math.sin(a), z: breeze.z + r * Math.cos(a), h: 3.6 + 1.1 * ((i * 5) % 4), size: 1.5 + .28 * (i % 4), yaw: -.5 + .35 * Math.sin(i * 2) }
})
export const windfarm = [[296, 772, 31], [328, 792, 33], [366, 774, 32]] as const
// Gates across the long way down: `yaw` faces whoever is coming.
const run = routes.find(r => r.name === 'descent')!
function gateway(s: number) {
  const i = run.points.findIndex(p => p.s >= s), { x, z } = run.points[i]!, next = run.points[i + 1]!, before = run.points[i - 1]!
  const yaw = Math.atan2(before.x - next.x, before.z - next.z)
  return { x, z, yaw, posts: (half: number) => [-half, half].map(d => ({ x: x + d * Math.cos(yaw), z: z - d * Math.sin(yaw) })) }
}
const start = gateway(15), end = gateway(run.length - 15), booth = { x: start.x + 6.6 * Math.cos(start.yaw), z: start.z - 6.6 * Math.sin(start.yaw) }

export const southPlates: readonly Nameplate[] = [
  { text: 'dino', base: { x: 150, z: 747 }, x: 150, up: 1.6, z: 747.12, yaw: .15, w: 3.6, h: .7, paint: '#c0572c' },
  { text: 'maze', base: { x: maze.x - maze.half - 1.2, z: 898.8 }, x: maze.x - maze.half - 1.42, up: 3.2, z: 898.8, yaw: -quarter, w: 3.5, h: .62, paint: '#2f5a3c' },
  { text: 'descent', base: start, x: start.x + .17 * Math.sin(start.yaw), up: 3.55, z: start.z + .17 * Math.cos(start.yaw), yaw: start.yaw, w: 4.8, h: .72, paint: '#a8382c' },
]
export const southLights = [{ x: bandstand.x, up: 3.4, z: bandstand.z }, { x: 56, up: 3.2, z: 338 }]

export const southStops: readonly Site[] = [
  {
    ...dino, room: 12,
    bodies: [...[[-1.6, -1.2], [-1.6, 1.2], [1.9, -1.2], [1.9, 1.2]].map(([a, b]) => ({ x: dino.x + a!, z: dino.z + b!, w: 0, d: 0, r: .75 })), { x: 150, z: 747, w: 1.5, d: 0, r: .15 }],
    near(brush) {
      const draw = brush(dino.x, dino.z), skin = '#5f9a5a', back = '#3f7a58', belly = '#b9cf8a'
      // Neck towards the road, tail towards the woods.
      draw('leaf', skin, 0, 3.6, 0, 3.4, 1.9, 1.7)
      draw('leaf', belly, 0, 3.1, 0, 2.9, 1.5, 1.45)
      for (const [x, z] of [[-1.6, -1.2], [-1.6, 1.2], [1.9, -1.2], [1.9, 1.2]] as const) {
        draw('pole', skin, x, 1.4, z, .62, 2.9, .62)
        draw('pole', back, x + .12, .16, z, .76, .34, .8)
        for (const k of [-.36, 0, .36]) draw('bud', cream, x + .74, .14, z + k, .14, .12, .12)
      }
      for (let i = 0; i < 9; i++) { const t = i / 8; draw('leaf', skin, 2.7 + 3.1 * t ** .8, 4.2 + 4.7 * t ** 1.15, 0, 1.05 - .55 * t, 1.05 - .35 * t, 1 - .52 * t, 0, 0, -.7) }
      draw('leaf', skin, 6.6, 9.3, 0, 1.15, .62, .6)
      draw('box', belly, 7, 8.98, 0, 1, .14, .7)
      for (const side of [-1, 1]) { draw('leaf', '#fff8e4', 6.6, 9.62, side * .42, .2, .2, .14); draw('leaf', '#23272a', 6.68, 9.65, side * .52, .1, .1, .08) }
      for (let i = 0; i < 10; i++) { const t = i / 9; draw('leaf', skin, -2.8 - 5.6 * t, 3.4 - 2.6 * t + 1.1 * t * t, .9 * Math.sin(t * 2.4), 1.2 * (1 - t * .86), .95 * (1 - t * .84), .95 * (1 - t * .84), i) }
      for (let i = 0; i < 15; i++) {
        const t = i / 14, x = 5.6 - 12 * t, y = t < .28 ? 8.4 - 11 * t : t < .62 ? 5.25 + .5 * Math.sin((t - .28) * 9) : 5 - (t - .62) * 9
        draw('cone', back, x, y + .3, .5 * Math.max(0, t - .6), .34, .72, .16)
      }
      for (let i = 0; i < 12; i++) draw('leaf', back, 2.4 * Math.sin(i * 2.1), 4 + 1 * Math.cos(i * 1.3), (i % 2 ? 1 : -1) * 1.45, .4, .34, .16, i)
      const board = brush(150, 747, .15)
      for (const x of [-1.4, 1.4]) board('pole', timber, x, .85, -.06, .08, 2.6, .08)
      board('box', timber, 0, 1.6, .02, 3.8, .9, .08)
      for (const [x, z] of [[-6, 6], [6.5, -5]] as const) bench(brush, dino.x + x, dino.z + z, x > 0 ? Math.PI : 0)
    },
    far(draw, ground) {
      const { x, z } = dino, y = ground(dino), skin = '#5f9a5a'
      draw.box(x, y + 3.6, z, 6, 3, 2.8, 0, skin)
      for (const a of [-1.6, 1.9]) for (const b of [-1.2, 1.2]) draw.box(x + a, y + 1.3, z + b, 1.1, 2.8, 1.1, 0, skin)
      draw.rod([x + 2.4, y + 4.2, z], [x + 5.8, y + 8.8, z], 1.2, skin)
      draw.box(x + 6.5, y + 9.2, z, 2, 1.1, 1.1, 0, skin)
      draw.rod([x - 2.4, y + 3.6, z], [x - 8, y + 1.8, z + .6], .9, skin)
    },
  },
  {
    x: maze.x, z: maze.z, room: 24,
    bodies: hedges.map(o => ({ x: o.x, z: o.z, w: o.w, d: o.d, r: .42, long: true })).concat({ x: maze.x, z: maze.z, w: 0, d: 0, r: .95, long: false }),
    near(brush) {
      const greens = ['#4f7f3c', '#5a8a42', '#456f38']
      hedges.forEach(({ x, z, w }, i) => {
        const draw = brush(x, z, w ? 0 : quarter)
        draw('box', '#3f6434', 0, .62, 0, maze.cell + .5, 1.5, .66)
        for (let k = 0; k < 5; k++) draw('aspen', greens[(i + k) % 3]!, -2 + k * 1.02, 1.16 + .1 * Math.sin(i * 3 + k * 5), .06 * Math.sin(k * 7 + i), .72, .5, .5, i + k)
        if (i % 5 === 0) draw('bud', '#f3ecdc', .8, 1.6, .3, .1, .1, .1)
      })
      const gate = brush(maze.x - maze.half - 1.2, 898.8, -quarter)
      for (const x of [-2.1, 2.1]) { gate('box', stone, x, 1.6, 0, .55, 3.6, .55); gate('leaf', '#4f7f3c', x, 3.8, 0, .6, .6, .6) }
      gate('box', timber, 0, 3.2, 0, 4.8, .9, .3)
      // In the middle, a tall pole with ribbons to be seen from every path.
      const heart = brush(maze.x, maze.z)
      heart('pole', stone, 0, .25, 0, 1, .7, 1)
      heart('pole', cream, 0, 3.6, 0, .09, 7, .09)
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; heart('box', ['#d9574a', '#e0a33c', '#2f7f8a', '#7a5ca0'][i % 4]!, Math.sin(a) * .62, 5.6, Math.cos(a) * .62, .16, 2.9, .03, a, -.4) }
      heart('leaf', '#e8c25a', 0, 7.3, 0, .34, .34, .34)
      for (let i = 0; i < 10; i++) heart('bud', ['#e9604a', '#ecbc47', '#efb8e8'][i % 3]!, 1.15 * Math.sin(i * .63), .5, 1.15 * Math.cos(i * .63), .16, .2, .16, i)
    },
    far(draw, ground) {
      for (const { x, z, w, d } of hedges) draw.box(x, ground({ x, z }) + .7, z, 2 * w + .8, 1.7, 2 * d + .8, 0, '#4f7f3c')
      draw.box(maze.x, ground(maze) + 3.6, maze.z, .3, 7, .3, 0, cream)
    },
  },
  {
    ...breeze, room: 13,
    bodies: pinwheels.map(({ x, z }) => ({ x, z, w: 0, d: 0, r: .18 })),
    near(brush) {
      pinwheels.forEach(({ x, z, h }, i) => {
        const mast = brush(x, z)
        mast('pole', stone, 0, .1, 0, .5, .5, .5)
        mast('pole', cream, 0, h / 2, 0, .08, h, .08)
        for (let k = 0; k < 5; k++) mast('tuft', '#93b048', .5 * Math.sin(k * 1.3 + i), .2, .5 * Math.cos(k * 1.3 + i), .1, .5, .1, k)
        for (let k = 0; k < 4; k++) mast('bud', ['#e9604a', '#ecbc47', '#ab77cc'][(k + i) % 3]!, .62 * Math.sin(k * 1.7 + i), .34, .62 * Math.cos(k * 1.7 + i), .08, .08, .08)
      })
      bench(brush, 436.5, 568, quarter)
    },
    far(draw, ground) { for (const { x, z, h } of pinwheels) draw.box(x, ground({ x, z }) + h / 2, z, .2, h, .2, 0, cream) },
  },
  ...windfarm.map(([x, z, h]): Site => ({
    x, z, room: 5, bodies: [{ x, z, w: 0, d: 0, r: 1 }],
    near(brush) {
      const mast = brush(x, z)
      mast('pole', '#eef0ec', 0, h / 2 - .5, 0, .46, h + 1, .46)
      mast('pole', stone, 0, 0, 0, 1.2, .9, 1.2)
      mast('box', '#4c6f8c', 0, 1.3, .46, .6, 1.5, .1)
    },
    far(draw, ground) { draw.box(x, ground({ x, z }) + h / 2, z, .85, h, .85, .4, '#eef0ec') },
  })),
  {
    ...fold, room: 11,
    bodies: [{ x: fold.x - 6, z: fold.z - 5, w: 2.1, d: 1.7, r: .4, solid: true }],
    near(brush) {
      const hut = brush(fold.x - 6, fold.z - 5)
      // Dry stone, one course over another, under a roof of turf.
      for (let y = 0; y < 5; y++) for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
        hut('slab', ['#9a9184', '#8a8276', '#a69c8d'][(i + y) % 3]!, -1.9 + i * .95 + (y % 2) * .2, .15 + y * .48, side * 1.75, 1, .52, .5)
        if (i < 4 && (side < 0 || y > 3 || i > 2 || i < 1)) hut('slab', ['#8a8276', '#a69c8d', '#9a9184'][(i + y) % 3]!, side * -2.1, .15 + y * .48, -1.4 + i * .95, .5, .52, 1)
      }
      for (const side of [-1, 1]) hut('box', '#6f8f3f', 0, 3.05, side * 1.1, 5.2, .26, 2.6, 0, side * .5)
      hut('box', '#7f9f48', 0, 3.68, 0, 5.3, .26, .6)
      hut('box', '#4b3a2c', 2.36, 1, .5, .1, 1.9, .95)
      paling(brush, [fold.x - 1.6, fold.z - 9], [fold.x + 9, fold.z - 9], timber)
      paling(brush, [fold.x + 9, fold.z - 9], [fold.x + 9, fold.z + 1], timber)
      const trough = resting(brush, fold.x + 5, fold.z - 6.4)
      trough('box', '#8b867c', 0, .28, 0, 2.6, .56, .8)
      trough('box', '#4fa3ad', 0, .53, 0, 2.3, .05, .55)
    },
    far(draw, ground) { sketchHouse(draw, fold.x - 6, ground(fold), fold.z - 5, 4.6, 2.4, 3.8, 0, '#9a9184', '#6f8f3f', 1.1) },
  },
  {
    ...bandstand, room: 12,
    bodies: [{ ...bandstand, w: 0, d: 0, r: 4.1 }],
    near(brush) {
      const draw = brush(bandstand.x, bandstand.z), blue = '#3f6f8a'
      draw('pole', stone, 0, .1, 0, 4.2, 1.3, 4.2, Math.PI / 8)
      draw('pole', plank, 0, .78, 0, 4, .1, 4, Math.PI / 8)
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, b = a + Math.PI / 8
        draw('box', cream, Math.sin(a) * 3.7, 2.5, Math.cos(a) * 3.7, .16, 3.5, .16, a)
        draw('box', cream, Math.sin(b) * 3.42, 4.1, Math.cos(b) * 3.42, 2.85, .34, .1, b)
        if (i !== 2) {
          draw('box', blue, Math.sin(b) * 3.42, 1.7, Math.cos(b) * 3.42, 2.75, .09, .08, b)
          for (let k = -4; k <= 4; k++) draw('box', cream, Math.sin(b) * 3.42 + Math.cos(b) * k * .3, 1.26, Math.cos(b) * 3.42 - Math.sin(b) * k * .3, .05, .85, .05, b)
        }
        for (let k = 0; k < 4; k++) draw('glow', ['#ffd98c', '#ff9f6a', '#8fd6c2'][(i + k) % 3]!, Math.sin(b) * 3.6 + Math.cos(b) * (k - 1.5) * .7, 3.8, Math.cos(b) * 3.6 - Math.sin(b) * (k - 1.5) * .7, .12, .16, .12)
      }
      draw('cone', blue, 0, 5.2, 0, 4.7, 2, 4.7)
      draw('cone', cream, 0, 6.5, 0, .9, .9, .9)
      draw('leaf', '#e8c25a', 0, 7.1, 0, .22, .22, .22)
      // Left ready for tonight: a double bass, a drum and a music stand.
      draw('leaf', '#9a5a34', -1.4, 1.6, -.9, .5, .72, .22, .4)
      draw('leaf', '#9a5a34', -1.4, 2.2, -.9, .36, .48, .2, .4)
      draw('box', '#4b2f20', -1.4, 2.95, -.9, .09, 1.1, .07, .4)
      draw('pole', '#c9493b', .9, 1.35, -1.3, .52, .5, .52, 0, quarter)
      draw('pole', cream, .9, 1.35, -1.3, .49, .54, .49, 0, quarter)
      draw('pole', iron, .4, 1.4, .8, .025, 1.2, .025)
      draw('box', iron, .4, 2.05, .8, .55, .4, .03, 0, -.5)
      for (let i = 0; i < 3; i++) for (const side of [-1, 1]) bench(brush, bandstand.x + 7 + i * 1.6, bandstand.z + side * 1.8, quarter * 3)
      for (let i = 0; i < 26; i++) { const a = .75 + i * .19; draw('bud', ['#e9604a', '#ecbc47', '#ab77cc', '#efb8e8'][i % 4]!, Math.sin(a + quarter) * 5.1, .3 - .012 * i, Math.cos(a + quarter) * 5.1, .2, .26, .2, i) }
      lamp(brush(56, 338.7, Math.PI), 3.4)
    },
    far(draw, ground) {
      const { x, z } = bandstand, y = ground(bandstand)
      draw.box(x, y + .4, z, 7.4, 1.4, 7.4, .4, stone)
      for (let i = 0; i < 4; i++) draw.box(x + 3.6 * Math.sin(i * quarter), y + 2.5, z + 3.6 * Math.cos(i * quarter), .2, 3.5, .2, 0, cream)
      draw.cone(x, y + 4.2, z, 4.7, 2.2, 0, '#3f6f8a', 8)
    },
  },
  {
    x: start.x, z: start.z, room: 8,
    bodies: [...start.posts(2.7).map(p => ({ ...p, w: 0, d: 0, r: .25 })), { ...booth, w: 1.2, d: 1.2, r: .4, solid: true }],
    near(brush) {
      const gate = brush(start.x, start.z, start.yaw)
      for (const x of [-2.7, 2.7]) { gate('box', '#a8382c', x, 2, 0, .34, 4.4, .34); for (let i = 0; i < 4; i++) gate('box', cream, x, .5 + i * 1, 0, .36, .34, .36) }
      gate('box', '#a8382c', 0, 3.55, 0, 5.8, .95, .3)
      for (let i = 0; i < 11; i++) gate('gable', i % 2 ? '#e0a33c' : cream, -2.6 + i * .52, 3.05, 0, .4, .42, .02, 0, Math.PI)
      gabled(brush(booth.x, booth.z, start.yaw), 3, 2.2, 2.6, '#a87c50', '#a8382c', cream, .9)
      pane(brush(booth.x, booth.z, start.yaw), 0, 1.4, 1.34, 1.2, .8, false)
    },
  },
  {
    x: end.x, z: end.z, room: 5,
    bodies: end.posts(3).map(p => ({ ...p, w: 0, d: 0, r: .22 })),
    near(brush) {
      const gate = brush(end.x, end.z, end.yaw)
      for (const x of [-3, 3]) gate('box', '#2b3338', x, 1.9, 0, .28, 4.2, .28)
      for (let i = 0; i < 14; i++) for (let k = 0; k < 2; k++) gate('box', (i + k) % 2 ? '#f3f0e4' : '#23272a', -2.93 + i * .45, 3.35 + k * .45, 0, .45, .45, .12)
      for (const x of [-4.2, 4.2]) gate('pole', '#e0a33c', x, .25, -.6, .3, 1.2, .3)
    },
  },
]
