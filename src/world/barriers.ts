import type { Point } from '../core/contracts'
import { shortcuts, type Shortcut } from '../data/shortcuts'
import { gateways } from './gateways'
import { generator } from './growth'
import type { Brush } from './palette'
import { routes } from './roads'
import type { Sketch } from './sketch'
import type { Site } from './sites'
import type { Body } from './zones'

// What stands at both sides of a gate in the open country, so the way through it is the only one: a
// dry-stone wall between fields, a ridge of rocks or a stockade of logs.
type Kind = NonNullable<Shortcut['barrier']>['kind']
type Spot = Point & { yaw: number, from: number, r: number, r2: number } // `from`: metres to the gate
type Style = {
  step: number // metres between two pieces
  half: number // metres it takes up to each side of its line
  solid?: number // from this many metres to the gate it is tall enough to hide the rider
  near(draw: ReturnType<Brush>, spot: Spot): void
  far(draw: Sketch, y: number, spot: Spot): void
}
const stones = ['#a8a093', '#8f897f', '#b9ae9c', '#9b9184', '#857f75'], moss = '#7d9150', bark = ['#7a5638', '#8a6444', '#6b4a2f']
const pick = <T>(list: readonly T[], r: number) => list[Math.floor(r * list.length)]!
// Rocks grow away from the gate, so its name can be read over them.
const tall = ({ from, r }: Spot) => Math.min(1.5 + from * .16, 3.1) + 1.7 * r

const styles: Record<Kind, Style> = {
  wall: {
    step: 1.05, half: .34,
    near(draw, { from, r, r2 }) {
      const lean = .05 * (r - .5)
      draw('slab', pick(stones, r), 0, .16, 0, .74, .56, 1.16, lean)
      draw('slab', pick(stones, r2), .03 * (r - .5), .54, .5 * (r2 - .5), .6, .42, 1.1, -lean)
      draw('crag', pick(stones, (r + r2) % 1), 0, .86 + .05 * r2, 0, .52, .3, .92 + .2 * r, lean * 2)
      if (r2 > .72) draw('slab', pick(stones, r * r2), .02, 1.06, .2, .34, .2, .42, r * 3)
      if (r < .16) draw('leaf', moss, .28, .5, 0, .16, .34, .42, r2 * 6)
      if (from > 6 && r2 < .1) draw('aspen', r > .5 ? '#6b9a48' : '#7fa64a', .2, .8, 0, .62 + .3 * r, .8 + .3 * r, .7, r * 6)
    },
    far(draw, y, { yaw, x, z, r }) { draw.box(x, y + .45, z, .55, 1.1, 1.1, yaw, pick(stones, r)) },
  },
  rocks: {
    step: 1.5, half: 1.05, solid: 9,
    near(draw, spot) {
      const { from, r, r2 } = spot, h = tall(spot)
      draw(r2 > .5 ? 'slab' : 'crag', pick(stones, r), .3 * (r2 - .5), h * .42, 0, 1.9 + .8 * r, h * 1.12, 2.3 + .7 * r2, r * 6, .1 * (r - .5), .16 * (r2 - .5))
      draw('crag', pick(stones, r2), .8 * (r > .5 ? 1 : -1), h * .2, .4, 1.3 + .6 * r2, h * .62, 1.5, r2 * 6)
      if (r > .55) draw('slab', pick(stones, r * r2), 1.5 * (r2 > .5 ? 1 : -1), .2, -.4, .8, .7 * r, .9, r * 9)
      if (r2 > .6) draw('leaf', moss, .3, h * .92, .2, .62, .1, .56, r * 6)
      if (from > 8 && r < .2) draw('fir', '#286c66', -.2, h + .5, 0, .5, 1.7, .5, r * 6)
    },
    far(draw, y, spot) { const h = tall(spot); draw.cone(spot.x, y - .4, spot.z, 1.5, h + .9, spot.r * 6, pick(stones, spot.r), 5) },
  },
  logs: {
    step: 2.4, half: .3,
    near(draw, { from, r, r2 }) {
      draw('pole', bark[2]!, 0, .85, -1.2, .13, 1.9 + .2 * r, .13, 0, .05 * (r - .5), .05 * (r2 - .5))
      for (const [i, y] of [.24, .62, 1, 1.36].entries()) {
        const thick = .17 + .035 * ((r * 7 + i * .37) % 1), side = i % 2 ? .06 : -.06
        draw('pole', bark[(i + Math.floor(r * 9)) % 3]!, side, y, .1 * (r2 - .5), thick, 2.75, thick, 0, Math.PI / 2 + .035 * (r2 - .5) * (i % 2 ? 1 : -1))
        // Fresh wood at the ends.
        for (const end of [-1, 1]) draw('pole', '#c9a273', side, y, end * 1.385 + .1 * (r2 - .5), thick * .86, .02, thick * .86, 0, Math.PI / 2)
      }
      if (r > .5) draw('crag', pick(stones, r2), .55 * (r2 > .5 ? 1 : -1), .16, .3, .8, .7 * r, .9, r * 6)
      if (r2 < .3) draw('leaf', moss, 0, 1.5, .3, .2, .07, .5)
      if (from > 5 && r2 > .78) { draw('pole', bark[1]!, .95, .2, -.3, .3, .5, .3); draw('pole', '#d9b98c', .95, .455, -.3, .26, .02, .26) }
    },
    far(draw, y, { x, z, yaw }) { draw.box(x, y + .75, z, .34, 1.5, 2.5, yaw, bark[1]!) },
  },
}

// Pieces along one side, from the gate outwards.
function along(line: readonly (readonly [number, number])[], step: number, seed: number) {
  const luck = generator(seed), spots: Spot[] = []
  let gone = 0, next = step / 2
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, l = Math.hypot(bx - ax, bz - az)
    for (; next < gone + l; next += step) {
      const t = (next - gone) / l
      spots.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(bx - ax, bz - az), from: next, r: luck(), r2: luck() })
    }
    gone += l
  }
  return spots
}

// Between the main road and a gate nothing tall may grow close to the way, or nobody would see it.
export const views: readonly (Point & { room: number })[] = shortcuts.flatMap(({ id, barrier }) => {
  if (!barrier) return []
  const { points } = routes.find(r => r.name === id)!, gate = gateways.find(o => o.id === id)!
  return points.filter((p, i) => i % 3 === 0 && Math.hypot(p.x - gate.x, p.z - gate.z) < 75).map(({ x, z }) => ({ x, z, room: 4 }))
})

const together = 6 // metres of a barrier that are built at once
export const barriers: readonly Site[] = shortcuts.flatMap(({ barrier }, n) => !barrier ? [] : barrier.sides.flatMap((line, k) => {
  const style = styles[barrier.kind], spots = along(line, style.step, n * 31 + k * 7 + 5), size = Math.round(together / style.step)
  return Array.from({ length: Math.ceil(spots.length / size) }, (_, i): Site => {
    const part = spots.slice(i * size, (i + 1) * size), { x, z } = part[Math.floor(part.length / 2)]!
    return {
      x, z, room: together / 2 + style.half + .5,
      bodies: part.flatMap(spot => {
        const { half, step, solid = Infinity } = style, dx = Math.sin(spot.yaw), dz = Math.cos(spot.yaw), n = Math.max(1, Math.ceil(step / 2 / half))
        // Round pieces close enough to each other to leave no gap, whichever way the line goes.
        return Array.from({ length: n }, (_, j): Body => {
          const at = ((j + .5) / n - .5) * step
          return { x: spot.x + dx * at, z: spot.z + dz * at, w: 0, d: 0, r: half, long: true, ...(spot.from > solid ? { solid: true } : {}) }
        })
      }),
      near(brush) { for (const spot of part) style.near(brush(spot.x, spot.z, spot.yaw), spot) },
      far(draw, ground) { for (const spot of part) style.far(draw, ground(spot), spot) },
    }
  })
}))
