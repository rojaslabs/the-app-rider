import type { boards } from '../../data/signs'
import { resting } from '../palette'
import { at, highways, type Route } from '../roads'
import type { Site } from '../sites'
import { bench, cream, iron, plank, quarter, stone, timber, type Nameplate } from './parts'

// Where the bus halts on its way round the valley: level and straight, away from any junction, with
// room for a shelter on one side of the road and a post with a bench across.
const circuit = highways[0]!, blue = '#2f6d8c'
const places: readonly { text: keyof typeof boards, x: number, z: number, side: 1 | -1 }[] = [
  { text: 'beach', x: 279, z: 44, side: -1 }, { text: 'cinema', x: 447, z: 193, side: 1 }, { text: 'balloons', x: 410, z: 474, side: 1 }, { text: 'dino', x: 135, z: 761, side: -1 },
  { text: 'condor', x: -287, z: 632, side: 1 }, { text: 'pines', x: -381, z: 156, side: -1 }, { text: 'wreck', x: -182, z: -6, side: 1 },
]
// `s` metres along the route, for whoever goes up (1) or down (-1) its length. The middle of the bus
// halts there; x, z and yaw are those of the shelter or the post, whose -z looks at the road.
export type Halt = { route: Route, s: number, way: 1 | -1, text: keyof typeof boards, sheltered: boolean, x: number, z: number, yaw: number }
export const halts: readonly Halt[] = places.flatMap(({ text, side, ...spot }) => ([1, -1] as const).map((way): Halt => {
  const p = at(circuit, spot.x, spot.z), i = circuit.points.indexOf(p), a = circuit.points[i - 1]!, b = circuit.points[i + 1]!
  const l = Math.hypot(b.x - a.x, b.z - a.z) * way, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, out = circuit.width / 2 + 2, ahead = 1.4
  return { route: circuit, s: p.s, way, text, sheltered: way === side, x: p.x - uz * out + ux * ahead, z: p.z + ux * out + uz * ahead, yaw: Math.atan2(-uz, ux) }
}))
// A spot `u` metres along the road and `v` away from it.
const beside = ({ x, z, yaw }: Halt, u: number, v: number) => ({ x: x + Math.cos(yaw) * u + Math.sin(yaw) * v, z: z - Math.sin(yaw) * u + Math.cos(yaw) * v })
const sheltered = halts.filter(o => o.sheltered)

export const busPlates: readonly Nameplate[] = sheltered.map(o => {
  const front = beside(o, 0, -1.365)
  return { text: o.text, base: { x: o.x, z: o.z }, ...front, up: 2.72, yaw: o.yaw + Math.PI, w: 2.5, h: .4, paint: '#28566f' }
})
export const busLights = sheltered.map(({ x, z }) => ({ x, z, up: 2.2 }))

export const busStops: readonly Site[] = halts.map((o): Site => ({
  x: o.x, z: o.z, room: 5.5,
  bodies: [
    { ...beside(o, 3, -.7), w: 0, d: 0, r: .12 },
    ...(o.sheltered ? [-1.6, -.8, 0, .8, 1.6].map(u => ({ ...beside(o, u, .62), w: 0, d: 0, r: .42 })) : [-.5, .5].map(u => ({ ...beside(o, u, .3), w: 0, d: 0, r: .4 }))),
  ],
  near(brush) {
    const draw = resting(brush, o.x, o.z, o.yaw)
    draw('box', stone, .4, -.12, -.35, 6.8, .3, 2.5)
    for (let i = 0; i < 6; i++) draw('box', i % 2 ? '#a59d91' : '#988f83', -2.42 + i * 1.13, -.1, -.35, 1.06, .3, 2.38)
    // The post, with a bus on both faces of its board.
    const mark = beside(o, 3, -.7), post = resting(brush, mark.x, mark.z, o.yaw)
    post('pole', iron, 0, 1.35, 0, .045, 2.9, .045)
    post('box', blue, 0, 2.5, 0, .07, .84, .84)
    post('box', cream, 0, 1.78, 0, .05, .42, .5)
    for (const face of [-1, 1]) {
      post('box', cream, face * .04, 2.54, 0, .012, .4, .58)
      post('box', blue, face * .048, 2.61, 0, .012, .14, .48)
      post('box', blue, face * .048, 2.43, 0, .012, .04, .58)
      for (const v of [-.17, .17]) post('box', cream, face * .04, 2.31, v, .012, .09, .12)
      for (let k = 0; k < 4; k++) post('box', '#6d7f86', face * .03, 1.9 - k * .08, 0, .012, .025, .36)
    }
    if (!o.sheltered) { bench(brush, o.x + Math.sin(o.yaw) * .3, o.z + Math.cos(o.yaw) * .3, o.yaw + Math.PI); return }
    // Three walls of planks to sit out of the wind, under a roof that slopes to the back.
    for (const u of [-1.85, 1.85]) {
      draw('box', timber, u, 1.25, .62, .14, 2.6, .14)
      draw('box', timber, u, 1.32, -.86, .14, 2.8, .14)
      draw('box', plank, u, .75, -.1, .06, 1.1, 1.4)
      draw('box', timber, u, 1.34, -.1, .1, .09, 1.5)
    }
    for (let k = 0; k < 4; k++) draw('box', k % 2 ? plank : '#9a7048', 0, .34 + k * .3, .64, 3.6, .28, .06)
    draw('pane', '#31505a', 0, 1.92, .64, 3.5, .74, .04)
    draw('box', timber, 0, 1.52, .64, 3.7, .09, .1)
    draw('box', timber, 0, 2.33, .64, 3.7, .1, .12)
    draw('box', plank, 0, .5, .28, 3.1, .08, .44)
    for (const u of [-1.2, 1.2]) draw('box', timber, u, .24, .28, .09, .5, .36)
    draw('box', blue, 0, 2.66, -.1, 4.4, .12, 2.3, 0, .14)
    draw('box', '#28566f', 0, 2.72, -1.32, 2.7, .5, .06)
    draw('box', cream, -1.79, 1.66, -.1, .03, .5, .7, 0, 0, 0)
    draw('glow', '#ffe2a6', 0, 2.44, -.1, 1.1, .07, .12)
    draw('glow', '#ffe2a6', 0, 2.44, -.1, .12, .07, .5, quarter)
  },
  ...(o.sheltered ? { far(draw, ground) {
    const y = ground(o)
    draw.box(o.x + Math.sin(o.yaw) * .6, y + 1.2, o.z + Math.cos(o.yaw) * .6, 3.7, 2.4, .2, o.yaw, plank)
    draw.box(o.x, y + 2.66, o.z, 4.4, .2, 2.3, o.yaw, blue)
  } } : {}),
}))
