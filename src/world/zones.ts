import type { Point } from '../core/contracts'
import { bounds, floorAt, lagoonAt, mysticLagoonAt, mysticWood, woodland } from './country'
import { views } from './barriers'
import { fieldsNear } from './fields'
import { plot } from './plot'
import { generator, patches, thicket } from './growth'
import { natural } from './landform'
import { forestBrookAt } from './mysticBrooks'
import type { Tree } from './outland'
import { tooSteep } from './relief'
import { clearGround } from './junctions'
import { sites, type Site } from './sites'

// The open country in squares of 64 m around the villa. What stands in each one is decided the first
// time anybody asks, always the same way, and long before it has to be drawn.
export type Body = { x: number, z: number, w: number, d: number, r: number, solid?: boolean, long?: boolean }
export type Zone = { key: number, i: number, j: number, west: number, north: number, trees: Tree[], sites: Site[], bodies: Body[] }

const { size } = plot
const before = Math.ceil((plot.west - bounds.west) / size), columns = before + Math.ceil((bounds.east - plot.west) / size), rows = Math.ceil((bounds.south - plot.north) / size)
export const extent = { west: plot.west - before * size, north: plot.north, east: plot.west + (columns - before) * size, south: plot.north + rows * size }
const inside = (i: number, j: number) => i >= before && i < before + plot.columns && j < plot.rows

const known = new Map<number, Zone>()
export function zone(i: number, j: number): Zone | undefined {
  if (i < 0 || j < 0 || i >= columns || j >= rows || inside(i, j)) return
  const key = j * columns + i
  let found = known.get(key)
  if (!found) known.set(key, found = settle(key, i, j))
  return found
}
export const zoneAt = ({ x, z }: Point) => zone(Math.floor((x - extent.west) / size), Math.floor((z - extent.north) / size))
export const allZones = () => Array.from({ length: columns * rows }, (_, k) => [k % columns, Math.floor(k / columns)] as const).filter(([i, j]) => !inside(i, j))

// Every zone that comes within `reach` metres.
export function zonesNear({ x, z }: Point, reach: number) {
  const found: Zone[] = []
  for (let i = Math.floor((x - reach - extent.west) / size); i <= Math.floor((x + reach - extent.west) / size); i++)
    for (let j = Math.floor((z - reach - extent.north) / size); j <= Math.floor((z + reach - extent.north) / size); j++) {
      const near = zone(i, j)
      if (near) found.push(near)
    }
  return found
}

const crown = { pine: .15, aspen: .19, bush: .34, giant: .2 }
const smooth = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }

// Room for plants: off the roads, the crops, the beach, the lagoons, forest brooks and whatever has been built.
export function open({ x, z }: Point, margin: number, built: readonly (Point & { room: number })[]) {
  return z > -23 && !floorAt(x, z) && lagoonAt(x, z) > 1.04 + .02 * margin && mysticLagoonAt(x, z) > 1.06 + .02 * margin && !forestBrookAt({ x, z })
    && !fieldsNear(x, z).some(f => Math.abs(x - f.x) < f.w + margin && Math.abs(z - f.z) < f.d + margin)
    && !built.some(o => Math.hypot(x - o.x, z - o.z) < o.room + margin) && clearGround({ x, z }, margin)
}

function settle(key: number, i: number, j: number): Zone {
  const west = extent.west + i * size, north = extent.north + j * size
  const luck = generator(key * 7919 + 41), ground = thicket(), trees: Tree[] = []
  const within = (o: Point, margin: number) => o.x >= west - margin && o.x < west + size + margin && o.z >= north - margin && o.z < north + size + margin
  const close = sites.filter(o => within(o, 40)), own = close.filter(o => within(o, 0)), kept = [...close, ...views.filter(o => within(o, 8))]
  function plant(x: number, z: number, kind: Tree['kind'], h: number, tight = 1) {
    if (x < west || z < north || x >= west + size || z >= north + size) return false
    const room = crown[kind] * h * tight
    if (!ground.fits(x, z, room) || !open({ x, z }, kind === 'bush' ? 1.1 : 1.5 + .07 * h, kept) || tooSteep({ x, z })) return false
    ground.add(x, z, room)
    trees.push({ x, z, kind, h })
    return true
  }
  // Old trees first, in stands with glades between them; younger ones gather around each.
  const inMystic = mysticWood(west + size / 2, north + size / 2) > .05
  const tries = inMystic ? 250 : 150
  for (let n = 0; n < tries; n++) {
    const x = west + size * luck(), z = north + size * luck(), pick = luck(), size1 = luck(), chance = luck()
    const wild = woodland(x, z), mystic = mysticWood(x, z), high = natural(x, z), grove = patches(x, z, 27, 1), stand = patches(x, z, 31, 2)
    // Woods thin out towards the summits, but grow ancient and dense inside Bosque Misterioso.
    const baseCover = (wild * smooth((grove - .34 + .16 * wild) / .17) + (1 - wild) * .5 * smooth((grove - .6) / .08)) * (1 - .75 * smooth((high - 62) / 20)) * (1 - smooth((high - 96) / 16))
    const cover = Math.max(baseCover, mystic * .97)
    if (chance > cover) {
      if (chance > .988) plant(x, z, 'aspen', 6 + 4 * size1, 1.5)
      else if (chance < cover + .06 && pick < .5) plant(x, z, 'bush', .7 + 1.3 * size1 ** 2)
      continue
    }
    const old = 1 - size1 ** 1.7
    if (mystic > .3 && pick < .34) {
      // Towering ancient forest giants exclusive to Bosque Misterioso (up to ~30 m tall).
      const h = 19 + 11 * old
      if (!plant(x, z, 'giant', h, .76)) continue
      for (let k = Math.floor(luck() ** 1.3 * 5); k > 0; k--) {
        const angle = luck() * Math.PI * 2, away = h * (.18 + .34 * luck()), young = luck(), bush = luck() < .55
        plant(x + Math.sin(angle) * away, z + Math.cos(angle) * away, bush ? 'bush' : 'pine', bush ? .9 + 1.6 * young : 8 + 9 * young, .68)
      }
      continue
    }
    const conifer = mystic > .3 ? .84 : wild > .5 ? .74 + .5 * (stand - .4) + .3 * smooth((high - 40) / 20) : .06 + .7 * smooth((stand - .56) / .12)
    const kind = pick < conifer ? 'pine' : 'aspen'
    const h = kind === 'pine' ? (mystic > .3 ? 13 + 11 * old : 8 + 10 * old) : 5 + 5.5 * old
    if (!plant(x, z, kind, h, mystic > .3 ? .74 : 1)) continue
    for (let k = Math.floor(luck() ** 1.4 * (mystic > .3 ? 5 : 3.4)); k > 0; k--) {
      const angle = luck() * Math.PI * 2, away = h * (.2 + .42 * luck()), young = luck(), bush = luck() < (mystic > .3 ? .46 : .28)
      plant(x + Math.sin(angle) * away, z + Math.cos(angle) * away, bush ? 'bush' : kind, bush ? .8 + 1.5 * young : h * (.24 + .5 * young ** 1.6), .7)
    }
  }
  // What is built may reach over into the next zone.
  const bodies: Body[] = [...close.flatMap(o => o.bodies.filter(b => within(b, 0))), ...trees.map(({ x, z, h }) => ({ x, z, w: 0, d: 0, r: .035 * h }))]
  return { key, i, j, west, north, trees, sites: own, bodies }
}
