import { bridge } from './bridge'
import { balustrade, rockFaces } from './cliffs'
import { fields } from './fields'
import { aspen, bush, pine } from './flora'
import { patches } from './growth'
import { lookout } from './landform'
import { lamps } from './layout'
import {
  arch, bales, barn, camp, cottage, free, gates, lighthouse, mill, picnic, random, roadLamps, shelters, signs, silo, station, tents, turbines, woods,
} from './outland'
import { createKit, painter, type Brush } from './palette'
import { groundHeight, height, overpass, tooSteep } from './relief'
import { nearWater } from './pools'
import { waterworks } from './waterworks'
import { clearOfRoads, onBridge, routes, townRoad } from './roads'
import { Group } from 'three'

type Draw = ReturnType<Brush>
const cream = '#f6ead0', iron = '#434b50', timber = '#7a5638', plank = '#a87c50', stone = '#8f897f', glass = '#31505a'

function tower(draw: Draw) {
  draw('pole', stone, 0, -.3, 0, 3, 1.8, 3)
  for (let i = 0; i < 7; i++) draw('pole', i % 2 ? '#c8402f' : cream, 0, 1.5 + i * 1.75, 0, 2.15 - i * .13, 1.76, 2.15 - i * .13)
  draw('pole', iron, 0, 12.55, 0, 2, .22, 2)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    draw('box', iron, Math.sin(a) * 1.88, 13.1, Math.cos(a) * 1.88, .06, 1, .06)
    draw('box', iron, Math.sin(a + .26) * 1.84, 13.58, Math.cos(a + .26) * 1.84, .96, .06, .06, a + .26)
    if (i % 2) draw('box', '#c8402f', Math.sin(a) * 1.08, 13.6, Math.cos(a) * 1.08, .09, 1.9, .09)
  }
  draw('pole', cream, 0, 12.8, 0, 1.15, .4, 1.15)
  draw('glow', '#ffeab0', 0, 13.6, 0, .8, 1, .8)
  draw('cone', '#c8402f', 0, 15.2, 0, 1.5, 1.3, 1.5)
  draw('leaf', '#d9b253', 0, 15.95, 0, .18, .18, .18)
  draw('box', timber, -2.03, 1.65, 0, .14, 2.1, 1.05)
  for (const y of [4.6, 8.4]) draw('pane', glass, -1.96 + (y - 4.6) * .07, y, 0, .1, .95, .5)
}

// Plain gabled building; the ridge runs along x.
function gabled(draw: Draw, w: number, h: number, d: number, wall: string, roof: string, trim: string, rise = d * .36) {
  draw('box', stone, 0, -.55, 0, w + .16, 1.5, d + .16)
  draw('box', wall, 0, h / 2, 0, w, h, d)
  draw('gable', wall, 0, h, 0, w, rise, d)
  const angle = Math.atan2(rise, d / 2), sheet = Math.hypot(rise, d / 2) * 1.14
  for (const side of [-1, 1]) {
    draw('box', roof, 0, h + rise * .44, side * d * .28, w + .7, .15, sheet, 0, side * angle)
    for (let i = -Math.floor(w / 1.1); i <= w / 1.1; i++)
      draw('box', roof, i * .55, h + rise * .44 + .09, side * d * .28, .05, .06, sheet, 0, side * angle)
    for (const end of [-1, 1]) draw('box', trim, end * w / 2, h / 2, side * d / 2, .2, h, .2)
  }
}
function pane(draw: Draw, x: number, y: number, z: number, w: number, h: number, faceX: boolean) {
  const s = Math.sign(faceX ? x : z)
  if (faceX) {
    draw('box', cream, x, y, z, .07, h + .2, w + .2)
    draw('pane', glass, x + s * .04, y, z, .05, h, w)
    draw('box', cream, x + s * .07, y, z, .03, .06, w)
  } else {
    draw('box', cream, x, y, z, w + .2, h + .2, .07)
    draw('pane', glass, x, y, z + s * .04, w, h, .05)
    draw('box', cream, x, y, z + s * .07, w, .06, .03)
  }
}

function farm(brush: Brush) {
  const draw = brush(barn.x, barn.z, 0)
  gabled(brush(barn.x, barn.z, Math.PI / 2), 11.4, 4.4, 8.6, '#a8382c', '#4c555c', cream, 3.3)
  // Big cross-braced doors facing the road.
  draw('box', cream, -4.32, 2, 0, .06, 3.7, 3.9)
  for (const side of [-1, 1]) {
    draw('box', '#8e2d24', -4.36, 1.9, side * .92, .06, 3.4, 1.7)
    for (const tilt of [-1, 1]) draw('box', cream, -4.41, 1.9, side * .92, .04, 3.6, .13, 0, tilt * .44)
    pane(draw, -4.33, 2, side * 4, 1.1, 1.1, true)
  }
  const drum = brush(silo.x, silo.z)
  drum('pole', '#c3c9c9', 0, 3.7, 0, 2, 8.6, 2)
  for (let i = 0; i < 6; i++) drum('pole', '#8f9a9d', 0, .6 + i * 1.4, 0, 2.04, .09, 2.04)
  drum('cone', '#7e8a8f', 0, 8.7, 0, 2.15, 1.5, 2.15)
  for (const [x, z] of bales) {
    const roll = brush(x, z, x * 1.7)
    roll('pole', '#dcb353', 0, .78, 0, .85, 1.3, .85, 0, 0, Math.PI / 2)
    roll('pole', '#b98d38', 0, .78, 0, .5, 1.32, .5, 0, 0, Math.PI / 2)
  }
  // Dutch-style mill; its sails turn in attractions.ts.
  const body = brush(mill.x, mill.z)
  body('pole', stone, 0, -.2, 0, 2.9, 2.6, 2.9)
  for (let i = 0; i < 6; i++) body('pole', i % 2 ? '#e9dcc0' : cream, 0, 1.7 + i * 1.15, 0, 2.55 - i * .17, 1.17, 2.55 - i * .17)
  body('cone', '#5b3d33', 0, 8.9, 0, 2.1, 2.3, 2.1)
  body('box', timber, 0, 8.1, 1.3, .35, .35, 1.7)
  body('box', timber, 0, 1.85, 2.4, 1.1, 2, .2)
  for (const y of [4, 6]) body('pane', glass, 0, y, 2.16 - (y - 4) * .15, .6, .85, .1)
}

function crops(brush: Brush) {
  for (const f of fields) {
    const [across, along] = f.crop === 'wheat' ? [.72, .62] : f.crop === 'lavender' ? [1.55, .52] : [1.35, 1.05]
    for (let x = f.x - f.w; x <= f.x + f.w; x += across) for (let z = f.z - f.d; z <= f.z + f.d; z += along) {
      // Sown by hand: rows wander, plants fail here and there and the field frays at its edges.
      const inset = Math.min(f.w - Math.abs(x - f.x), f.d - Math.abs(z - f.z)), vigour = patches(x, z, 6, 13)
      if (inset < 3.2 * patches(x, z, 3.4, 14) - .7 || random() < .05 + .5 * Math.max(0, .36 - vigour) * 4) continue
      const stray = f.crop === 'wheat' ? .7 : .3
      const p = { x: x + stray * (random() - .5) + .55 * Math.sin(z * .23 + f.x), z: z + .5 * (random() - .5) }
      if (!clearOfRoads(p, .7) || bales.some(([bx, bz]) => Math.hypot(p.x - bx, p.z - bz) < 1.5)) continue
      // Sunflowers all look the same way, towards the morning sun.
      const turn = random(), draw = brush(p.x, p.z, f.crop === 'sunflower' ? Math.PI / 2 + turn - .5 : turn * 6, false), r = random()
      if (f.crop === 'wheat') {
        const h = (.62 + .3 * r) * (.7 + .6 * vigour)
        draw('tuft', r > .5 ? '#e0b34a' : '#cf9a35', 0, h * .45, 0, .11 + .07 * r, h, .11 + .07 * r, 0, .12 * (turn - .5))
        draw('tuft', '#f0cd6c', .15, h * .5, .1, .08, h * 1.14, .08, 1, 0, .22 * (r - .3))
        draw('tuft', '#dca944', -.13, h * .42, -.08, .07, h * .9, .07, 2, .1, -.2 * r)
      } else if (f.crop === 'lavender') {
        // A grey-green cushion with thin spikes leaning outwards.
        const h = (.3 + .16 * r) * (.75 + .5 * vigour)
        draw('leaf', '#6d8a5b', 0, h * .3, 0, h * .62, h * .5, h * .62, turn * 6)
        for (let k = 0; k < 6; k++) {
          const a = k * 1.05 + turn, out = h * (.18 + .3 * ((k * .618 + r) % 1))
          draw('tuft', (k + r * 9) % 3 > 1.4 ? '#8a5cc2' : '#a67ad6', Math.sin(a) * out, h * .92, Math.cos(a) * out, .035, h * (.8 + .4 * ((k * .37 + r) % 1)), .035, a, .35)
        }
      } else {
        const h = (1.05 + .75 * r) * (.75 + .45 * vigour)
        draw('pole', '#5c7f35', 0, h / 2, 0, .03, h, .03)
        draw('leaf', '#6f9a3d', .16, h * .5, 0, .2, .03, .11, r, 0, .4)
        draw('leaf', '#6f9a3d', -.15, h * .66, .05, .18, .03, .1, r, 0, -.4)
        draw('cone', '#f7b521', 0, h, .07, .27, .09, .27, 0, -1.25)
        draw('leaf', '#5b3520', 0, h + .02, .13, .13, .13, .05)
      }
    }
  }
}

function campsite(brush: Brush) {
  for (const [x, z, yaw, colour] of tents) {
    const draw = brush(x, z, yaw)
    draw('gable', colour, 0, -.05, 0, 2.7, 1.55, 2.3)
    draw('box', '#fff1d0', 1.36, .5, 0, .04, 1, .75)
    for (const side of [-1, 1]) for (const end of [-1.3, 1.3]) draw('box', cream, end, .3, side * 1.4, .02, .02, .9, 0, side * .55)
  }
  const fire = brush(camp.x, camp.z)
  for (let i = 0; i < 9; i++) fire('leaf', i % 2 ? stone : '#6f6a62', Math.sin(i * .7) * .55, .08, Math.cos(i * .7) * .55, .17, .14, .16, i)
  for (const a of [0, 1.05, 2.1]) fire('box', '#4b3324', 0, .13, 0, .11, .11, .8, a, .2)
  for (const a of [.4, 2.5, 4.3]) {
    fire('pole', timber, Math.sin(a) * 2, .24, Math.cos(a) * 2, .2, 1.5, .2, a, 0, Math.PI / 2)
  }
  // Strings of lights between two poles.
  for (const [x, z] of [[-3.4, 2.6], [3.2, 3.6]] as const) fire('pole', timber, x, 1.5, z, .06, 3.4, .06)
  for (let i = 0; i <= 10; i++) {
    const t = i / 10
    fire('glow', ['#ffc75a', '#ff8a5a', '#8fd6c2'][i % 3]!, -3.4 + 6.6 * t, 3.05 - 2.2 * t * (1 - t), 2.6 + t, .11, .13, .11)
  }
}

function gasStation(brush: Brush) {
  const draw = brush(station.x, station.z)
  draw('box', '#8b8a86', 0, -.3, -.3, 12.6, .84, 6.8)
  draw('box', cream, 0, 1.85, 0, 11.4, 3.8, 5.4)
  draw('box', '#b43f30', 0, 3.86, 0, 11.8, .34, 5.8)
  draw('box', '#2f7f78', 0, 4.1, 0, 11.6, .18, 5.6)
  for (const x of [-3.9, -1.4, 3.6]) {
    draw('box', iron, x, 1.5, -2.73, 2.2, 2.1, .06)
    draw('pane', glass, x, 1.5, -2.78, 2, 1.9, .05)
  }
  draw('box', timber, 1.1, 1.2, -2.75, 1.2, 2.4, .1)
  for (let i = -5; i <= 5; i++) draw('box', i % 2 ? cream : '#c9493b', -2.6 + i * .5, 2.75, -3.3, .5, .07, 1.2, 0, -.34)
  // Canopy and pumps.
  for (const dx of [-3.6, 3.6]) {
    draw('box', '#d7d4cb', dx, .16, -7, 2.4, .2, .95)
    draw('box', cream, dx, 2.4, -7, .3, 4.7, .3)
    for (const side of [-.72, .72]) {
      draw('box', '#c9493b', dx + side, .95, -7, .6, 1.4, .5)
      draw('glow', '#cfeede', dx + side, 1.32, -7.27, .4, .3, .03)
      draw('box', iron, dx + side, 1.72, -7, .64, .14, .54)
    }
    draw('glow', '#fff0c8', dx, 4.52, -7, 1.6, .06, 1)
  }
  draw('box', cream, 0, 4.82, -7, 11.8, .5, 4.7)
  draw('box', '#c9493b', 0, 4.82, -7, 11.9, .2, 4.8)
  // Terrace of the café.
  for (const [x, z] of [[-7.2, -1.6], [-7.4, 1.4]] as const) {
    draw('pole', plank, x, .78, z, .5, .06, .5)
    draw('pole', iron, x, .4, z, .05, .75, .05)
    draw('cone', x < -7.3 ? '#2f7f78' : '#e0a33c', x, 2.35, z, 1.25, .5, 1.25)
    draw('pole', cream, x, 1.5, z, .035, 1.5, .035)
  }
}

function details(brush: Brush) {
  const house = brush(cottage.x, cottage.z)
  gabled(house, 5.4, 2.7, 4.2, cream, '#c8402f', '#2f6f8a')
  for (const z of [-1.1, 1.1]) pane(house, -2.72, 1.5, z, .8, .9, true)
  for (const x of [-1.4, 1.4]) pane(house, x, 1.5, -2.12, .8, .9, false)
  house('box', '#2f6f8a', 0, 1.05, -2.13, .95, 2.1, .08)

  // Lookout: railing towards the town and the lake, telescope, bench and flag.
  const top = brush(lookout.x, lookout.z)
  for (let i = 0; i < 9; i++) {
    const a = 1.25 + i * .25, x = Math.sin(a) * 5, z = Math.cos(a) * 5
    const y = groundHeight({ x: lookout.x + x, z: lookout.z + z }) - groundHeight(lookout)
    top('box', timber, x, y + .5, z, .13, 1.2, .13)
    if (i) for (const h of [.55, 1]) top('box', plank, Math.sin(a - .125) * 4.96, y + h, Math.cos(a - .125) * 4.96, 1.3, .09, .07, a - .125)
  }
  top('pole', iron, 3, .65, -2.6, .07, 1.5, .07)
  top('pole', '#c79a45', 3.1, 1.5, -2.7, .13, .85, .13, -2.3, Math.PI / 2 + .1)
  top('pole', cream, 2.2, 3, 3, .05, 6.6, .05)
  for (let i = 0; i < 5; i++) top('box', i < 2 ? '#e0a33c' : '#2f7f78', 2.45 + i * .3, 5.75 + .05 * Math.sin(i * 1.7), 3 + .07 * Math.sin(i * 1.4), .31, .95, .03)

  for (const [x, z] of picnic) {
    const set = brush(x, z)
    set('box', plank, 0, .76, 0, 1.9, .08, .8)
    for (const side of [-1, 1]) {
      set('box', plank, 0, .45, side * .72, 1.9, .07, .28)
      set('box', timber, side * .7, .36, 0, .09, .82, 1.5)
    }
  }
  // Bus shelters with a lit panel.
  shelters.forEach(([x, z], i) => {
    const stop = brush(x, z, i ? -Math.PI / 2 : 0)
    for (const sx of [-1.7, 1.7]) stop('box', iron, sx, 1.2, .4, .09, 2.6, .09)
    stop('pane', glass, 0, 1.35, .45, 3.3, 1.7, .05)
    stop('box', '#c9493b', 0, 2.55, -.1, 3.9, .12, 1.7, 0, .06)
    stop('box', plank, 0, .5, .15, 2.4, .08, .42)
    stop('glow', '#dff3e6', 1.68, 1.4, -.05, .06, 1.2, .7)
  })
  for (const { x, z } of gates) {
    const gate = brush(x, z, 0, true, height({ x, z }))
    for (const side of [-4.6, 4.6]) {
      const drop = groundHeight({ x, z: z + side }) - height({ x, z })
      gate('box', stone, 0, drop + .4, side, .75, 1.5, .75)
      gate('box', timber, 0, 3 + drop / 2, side, .34, 6 - drop, .34)
    }
    gate('box', timber, 0, 6.02, 0, .4, .3, 10.4)
    gate('box', timber, 0, 4.76, 0, .26, .2, 9)
    gate('box', '#7c3527', 0, 5.35, 0, .3, 1, 5.8)
    for (const side of [-1, 1]) {
      gate('box', '#a43e36', side * .42, 6.32, 0, .95, .12, 10.9, 0, 0, -side * .42)
      gate('glow', '#ffd98c', 0, 4.4, side * 3.6, .24, .34, .24)
    }
  }
  for (const { x, z, yaw } of signs) {
    const post = brush(x, z, yaw)
    for (const side of [-.8, .8]) post('box', iron, side, 1.2, -.02, .08, 3.3, .08)
    post('box', '#cfd4d1', 0, 2.35, 0, 2.6, 1.04, .08)
  }
}

function rockArch(brush: Brush) {
  const [a, b] = arch.feet, colours = ['#b98f6c', '#cda57f', '#a67f63', '#c49a76']
  const base = height(arch) - .3, draw = brush(0, 0, 0, true, 0)
  // The valley side stands on a pillar that reaches down past the road.
  const low = groundHeight(a) < groundHeight(b) ? a : b
  for (let y = groundHeight(low), i = 0; y < base; y += 1.5, i++)
    draw('leaf', colours[i % 4]!, low.x + Math.sin(i * 5) * .3, y, low.z + Math.cos(i * 3) * .3, 2.5, 1.7, 2.5, i * 1.3, i)
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, y = base + 9.4 * Math.sin(Math.PI * t) ** .62
    const thick = 2.5 - 1 * Math.sin(Math.PI * t)
    for (let k = 0; k < 2; k++)
      draw('leaf', colours[(i + k) % 4]!, a.x + (b.x - a.x) * t + Math.sin(i * 7 + k * 3) * .5, y + thick * .25 + (k ? .9 : 0), a.z + (b.z - a.z) * t + Math.cos(i * 5 + k) * .5,
        thick * (k ? .8 : 1.05), thick * (k ? .7 : .95), thick * (k ? .85 : 1.1), i * 1.3 + k, i)
    if (i > 3 && i < 11 && i % 2) draw('aspen', '#5f8c41', a.x + (b.x - a.x) * t, y + 2.5, a.z + (b.z - a.z) * t, .9, .5, .9, i)
  }
}

export const lanterns: { x: number, y: number, z: number }[] = []

export function outskirts() {
  const root = new Group(), kit = createKit()
  lanterns.length = 0
  root.name = 'outskirts'
  // One set of batches per area, so whatever lies behind the camera is skipped.
  const areas = new Map<string, ReturnType<typeof painter>>()
  const area = (x: number, z: number) => {
    const key = Math.floor((x + 100) / 62) + ':' + Math.floor((z + 100) / 62)
    if (!areas.has(key)) {
      const group = new Group()
      root.add(group)
      areas.set(key, painter(group, kit))
    }
    return areas.get(key)!.brush
  }
  tower(area(lighthouse.x, lighthouse.z)(lighthouse.x, lighthouse.z))
  farm(area(barn.x, barn.z))
  crops((x = 0, z = 0, ...rest) => area(x, z)(x, z, ...rest))
  campsite(area(camp.x, camp.z))
  gasStation(area(station.x, station.z))
  details((x = 0, z = 0, ...rest) => area(x, z)(x, z, ...rest))
  rockArch(area(arch.x, arch.z))
  const spread: Brush = (x = 0, z = 0, ...rest) => area(x, z)(x, z, ...rest)
  rockFaces(spread)
  balustrade(spread)
  waterworks(spread)
  for (const [x, z, h] of turbines) {
    const mast = area(x, z)(x, z)
    mast('pole', '#eef0ec', 0, h / 2 - .5, 0, .42, h + 1, .42)
    mast('pole', stone, 0, 0, 0, 1.1, .8, 1.1)
  }

  const crossing = new Group(), span = painter(crossing, kit)
  bridge(span.brush, (x, y, z) => lanterns.push({ x, y, z }))
  span.finish()
  root.add(crossing)

  for (const { x, z, h, kind, far } of woods) {
    const tree = area(x, z)(x, z, x + z, !far)
    if (far) {
      // Distant belt: three cones are enough.
      const tone = ['#1e585c', '#286c66', '#2f6f58'][Math.floor(h * 7) % 3]!
      tree('pole', '#634338', 0, h * .2, 0, h * .02, h * .5, h * .02)
      for (const [y, r] of [[.36, .22], [.6, .16], [.83, .1]] as const) tree('fir', tone, 0, h * y, 0, h * r, h * .4, h * r, y * 9)
    } else if (kind === 'pine') pine(tree, h, 1 + Math.floor(h * 13) % 13)
    else if (kind === 'aspen') aspen(tree, h, Math.floor(h * 17), Math.floor(h * 31) % 5 < 2)
    else bush(tree, h, Math.floor(h * 97))
  }

  // Grasses, flowers and stones along every road, and marker posts on the ring.
  const blooms = ['#efb8e8', '#faf1c4', '#ecbc47', '#ab77cc', '#e9604a']
  for (const route of routes) {
    const street = route.surface === 'street'
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1]!, b = route.points[i]!, l = Math.hypot(b.x - a.x, b.z - a.z)
      for (let k = 0; k < 20; k++) {
        const t = random(), side = random() < .5 ? -1 : 1, off = route.width / 2 + .5 + 4.2 * random() ** 2
        const p = { x: a.x + (b.x - a.x) * t - (b.z - a.z) / l * side * off, z: a.z + (b.z - a.z) * t + (b.x - a.x) / l * side * off }
        if (p.z < -28 || townRoad(p) < 7.6 || tooSteep(p) || nearWater(p, .5) || overpass(p) || (Math.abs(p.x - station.x) < 8.7 && p.z > station.z - 11 && p.z < station.z + 3) || !clearOfRoads(p, .4)) continue
        const thick = patches(p.x, p.z, 4.5, 9)
        if (thick < .44) continue
        const tuft = area(p.x, p.z)(p.x, p.z, random() * 6, false), h = .1 + .55 * (thick - .4) + .24 * random() ** 2
        for (const j of [-1, 0, 1]) tuft('tuft', j ? '#b3c458' : '#8bab45', j * .08, h * .45, 0, .06, h + .1, .06, j, 0, j * -.34)
        if (k % 4 === 0) tuft('bud', blooms[Math.floor(patches(p.x, p.z, 11, 12) * 9) % 5]!, .05, h + .06, .04, .06, .06, .06)
        if (k === 7 && i % 3 === 0) tuft('leaf', stone, .3, .05, .2, .22, .16, .19, i)
      }
      if (street && !route.deadEnd && i % 4 === 0) for (const side of [-1, 1]) {
        const off = route.width / 2 + .55
        const p = { x: a.x - (b.z - a.z) / l * side * off, z: a.z + (b.x - a.x) / l * side * off }
        if (onBridge(p.z) || overpass(p) || townRoad(p) < 9 || !clearOfRoads(p, .4)) continue
        const post = area(p.x, p.z)(p.x, p.z, Math.atan2(b.x - a.x, b.z - a.z), false)
        post('box', '#eef0ea', 0, .42, 0, .11, 1, .08)
        post('box', '#23282b', 0, .76, 0, .115, .16, .085)
        post('glow', side > 0 ? '#ff8a3a' : '#fff3d0', 0, .76, 0, .07, .1, .1)
      }
    }
  }
  // Tussocks over the open country: thick in the middle, thinning out, with one flower to each.
  for (let i = 0; i < 900; i++) {
    const cx = -104 + 238 * random(), cz = -26 + 158 * random(), rich = random()
    if (patches(cx, cz, 17, 10) < .43) continue
    const reach = .5 + 1.9 * random(), bloom = blooms[Math.floor(patches(cx, cz, 26, 11) * 9) % 5]!
    for (let k = 2 + Math.floor(10 * rich ** 2 * reach / 2); k > 0; k--) {
      const a = random() * 6.3, off = random() ** .8, x = cx + reach * off * Math.sin(a), z = cz + reach * off * Math.cos(a)
      if ((!free(x, z, .5) && !(x < -29 && free(x, z, .2))) || tooSteep({ x, z }) || nearWater({ x, z }, .5)) continue
      const tuft = area(x, z)(x, z, random() * 6, false), h = (.2 + .42 * rich * (1 - off * .7)) * (.7 + .6 * random())
      for (const j of [-1, 0, 1]) tuft('tuft', j ? '#bccb5c' : '#93b048', j * .1, h * .45, 0, .05 + .07 * h, h + .1, .05 + .07 * h, j, 0, j * -(.25 + .3 * random()))
      if (random() < .3 * rich) tuft('bud', bloom, 0, h + .07, 0, .06, .06, .06)
    }
  }
  for (const { x, z, yaw } of roadLamps) {
    // The arm reaches over the road, square to the direction of travel.
    const draw = area(x, z)(x, z, yaw)
    draw('pole', iron, 0, .3, 0, .13, .8, .13)
    draw('pole', '#79858a', 0, 2.8, 0, .07, 5.8, .07)
    draw('box', '#79858a', -.75, 5.75, 0, 1.6, .08, .08, 0, 0, -.08)
    draw('glow', '#ffe2a6', -1.5, 5.74, 0, .5, .08, .24)
    const base = groundHeight({ x, z })
    lanterns.push({ x: x - 1.5 * Math.cos(yaw), y: base + 5.4, z: z + 1.5 * Math.sin(yaw) })
  }
  for (const [x, z] of lamps) lanterns.push({ x, y: groundHeight({ x, z }) + 5.2, z })
  for (const { finish } of areas.values()) finish()
  return root
}
