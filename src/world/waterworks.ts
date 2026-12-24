import { parapetEnds } from './parapet'
import { beds, brooks, headwaters, landing, outlets, streams } from './pools'
import type { Brush } from './palette'
import { basins, groundHeight, height, levels, span } from './relief'
import { ringSpot } from './ringline'
import { clearOfRoads } from './roads'

const stone = '#c9b08c', dark = '#a58d6d', pale = '#dcc7a4', hollow = '#10171a'
const rocks = ['#9a9184', '#aea08c', '#857d72', '#b9a88e']

// Everything that explains where the water comes from and where it goes: springs in the rock,
// culverts under the ring road, a stony bed and the bridge that carries the avenue over it.
export function waterworks(brush: Brush) {
  headwaters.forEach((line, k) => {
    const a = line[0]!, b = line[2]!, l = Math.hypot(b.x - a.x, b.z - a.z), y = levels[k]![0]!
    const draw = brush(a.x - (b.x - a.x) / l * .5, a.z - (b.z - a.z) / l * .5, Math.atan2(b.x - a.x, b.z - a.z), true, y)
    draw('leaf', hollow, 0, .5, .15, a.half * 1.02, 1.45, .7)
    for (const [x, h, z, w, tall, turn] of [[-2.6, .5, .3, 2.1, 3, .3], [2.7, .4, .2, 2.2, 2.7, -.4], [-1.3, 2.5, .2, 3, 1.8, .1], [1.6, 2.6, 0, 3.1, 1.9, -.15], [0, 3.9, -.7, 3.6, 1.9, .5]] as const)
      draw(turn > 0 ? 'slab' : 'crag', turn > .2 ? '#cfab82' : '#dcb98f', x, h, z, w, tall, 2, turn, 0, turn * .3)
  })

  streams.forEach(({ s, ux, uz }, k) => {
    const yaw = Math.atan2(-uz, ux), road = height(ringSpot(s)), level = basins[k]!.level
    // Where the pool drains: a low arch below the verge.
    const inlet = ringSpot(s, 1.15), into = brush(inlet.x, inlet.z, yaw, true, level)
    into('box', stone, 0, (road - level - .55) / 2, .15, 3.2, road - level + .85, .7)
    into('box', pale, 0, road - level + .19, .15, 3.5, .13, .86)
    into('box', hollow, 0, 0, -.2, 1.7, .62, .06)
    into('box', dark, 0, .38, -.24, 2.3, .16, .2)
    for (const side of [-1, 1]) into('box', dark, side * 1, 0, -.24, .32, .7, .2)
    // Where it comes out again, on the face of the wall.
    const mouth = outlets[k]!, out = brush(mouth.x, mouth.z, yaw, true, level - .55), foot = level - .55 - groundHeight(ringSpot(s, -14.5))
    out('box', stone, 0, -foot / 2 + .3, -.62, 3.5, foot + 1.9, 1.3)
    out('box', dark, 0, 1.28, -.5, 3.9, .26, 1.6)
    out('box', hollow, 0, .42, .04, 1.9, 1.1, .1)
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * i / 8
      out('box', i === 4 ? pale : dark, -Math.cos(a) * 1.12, .42 + Math.sin(a) * .72, .06, .34, .42, .2, 0, 0, Math.cos(a) * .9)
    }
    out('box', dark, 0, -.2, .12, 2.5, .16, .5)
  })

  // Single arch, wide enough for both lanes, with its parapets.
  const { route, reach } = span, opening = 3.5, spring = span.level + .25
  for (let d = -reach + .25; d < reach; d += .5) {
    const p = { x: span.x + d, z: route.points.reduce((a, b) => Math.abs(a.x - span.x - d) < Math.abs(b.x - span.x - d) ? a : b).z }
    const top = height(p) - .1, crown = height({ x: span.x, z: span.z }) - .75
    const low = Math.abs(d) < opening ? spring + (crown - spring) * Math.sqrt(1 - (d / opening) ** 2)
      : Math.min(...[-4.1, 4.1].map(z => groundHeight({ x: p.x, z: p.z + z }))) - .4
    if (top > low) brush(p.x, p.z, 0, true, 0)('box', Math.round(d * 2) % 2 ? stone : '#c2a884', 0, (top + low) / 2, 0, .52, top - low, 8.3)
  }
  for (const side of [-1, 1]) for (let i = 0; i <= 16; i++) {
    const a = Math.PI * i / 16, rise = height({ x: span.x, z: span.z }) - .75 - spring
    brush(span.x - Math.cos(a) * (opening + .1), span.z + side * 4.16, 0, true, spring + Math.sin(a) * (rise + .16))(
      'box', i === 8 ? pale : dark, 0, 0, 0, .5, .56, .14, 0, 0, Math.atan2(Math.cos(a) * (rise + .16), Math.sin(a) * (opening + .1)))
  }
  for (const { a, b } of parapetEnds) {
    const length = Math.hypot(b.x - a.x, b.z - a.z), rise = b.y - a.y, tilt = -Math.atan2(rise, length)
    const draw = brush(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), true, a.y)
    draw('box', stone, 0, .3 + rise / 2, length / 2, .4, .95, Math.hypot(length, rise), 0, tilt)
    draw('box', pale, 0, .82 + rise / 2, length / 2, .54, .13, Math.hypot(length, rise), 0, tilt)
  }

  // Boulders and reeds along the brooks.
  brooks.forEach((line, k) => {
    for (let i = 2; i < line.length; i++) {
      const p = line[i]!, q = line[i - 1]!, l = Math.hypot(p.x - q.x, p.z - q.z), level = levels[k + beds.length - 2]![i]!
      if (p.s < landing + 2 || p.z < -30) continue
      for (let j = 0; j < 3; j++) {
        const luck = Math.abs(Math.sin(i * 12.9898 + j * 78.233 + k * 7) * 43758.5453) % 1, side = j % 2 ? 1 : -1
        const off = side * (p.half + .55 - .9 * luck), at = { x: p.x - (p.z - q.z) / l * off, z: p.z + (p.x - q.x) / l * off }
        if (!clearOfRoads(at, 1)) continue
        const draw = brush(at.x, at.z, luck * 20, luck < .6, level), size = .16 + .42 * luck ** 2
        if (j < 2) draw('leaf', rocks[Math.floor(luck * 97) % 4]!, 0, -.08, 0, size * 1.2, size * .8, size, luck * 9)
        else if (luck > .45) for (let n = 0; n < 5; n++) {
          const h = .5 + .5 * Math.abs(Math.sin(n * 3 + i))
          draw('tuft', n % 2 ? '#8ba34a' : '#6f8a3c', .12 * Math.sin(n * 2.4), h * .4, .12 * Math.cos(n * 2.4), .045, h, .045, n, 0, .14 * Math.sin(n * 5))
        }
      }
    }
  })
}
