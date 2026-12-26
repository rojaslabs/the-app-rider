import type { Floor, Point, Sounding } from '../core/contracts'
import { inland, shoreline } from '../data/island'
import { bounds, lagoon, lagoonAt, mysticLagoon, mysticLagoonAt, mysticWood, smooth } from './country'
import { forestBrookLines } from './mysticBrooks'
import type { VehicleType } from './fleet'
import { haunt } from './gulls'
import { offshore } from './landform'
import { trees } from './layout'
import { mill, woods, type Tree } from './outland'
import { beds, brooks, pools } from './pools'
import { belfry } from './stops/first'
import { carousel, wheel } from './stops/plain'
import { boats } from './stops/port'
import { clockSpot, fountainSpot } from './islandLife'
import { terrain } from './terrain'
import { landings, waterAt } from './water'
import { zonesNear } from './zones'

type Source = { -readonly [K in keyof Sounding]-?: Sounding[K] }
type Rider = Point & { yaw: number, speed: number }
type Heavens = { hour: number, night: number, rain: number }
type Beast = Point
type Herd = { herd: Point & { species: string }, flock: readonly Beast[] }
type Passing = { model: { position: Point, rotation: { y: number } }, speed: number, special: boolean, type: VehicleType }
// What the rain falls on around the rider, everything from 0 to 1.
type Air = { rain: number, trees: number, wood: number, water: number }

const source = (sound: string, { x, z }: Point, level = 1): Source => ({ id: `${sound} ${x.toFixed(1)} ${z.toFixed(1)}`, sound, x, z, level, pitch: 1 })
const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
// Chance that always comes out the same for a square of land.
const chance = (i: number, j: number, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s) }
const closest = (list: readonly Source[], p: Point, most: number, reach: number) =>
  list.filter(o => away(o, p) < reach).sort((a, b) => away(a, p) - away(b, p)).slice(0, most)

// Places that never change, each one taken from whoever draws it.
const beach = Array.from({ length: Math.floor((bounds.east - bounds.west) / 36) + 1 }, (_, i) => {
  const x = bounds.west + i * 36
  return source('waves', { x, z: offshore(x, 0) })
})
for (let i = 0; i < shoreline.length; i += 6) beach.push(source('waves', shoreline[i]!))
const banks = [
  ...Array.from({ length: 7 }, (_, i) => {
    const a = i / 7 * Math.PI * 2, p = { x: lagoon.x + lagoon.w * Math.cos(a), z: lagoon.z + lagoon.d * Math.sin(a) }, r = 1 / lagoonAt(p.x, p.z)
    // Little wind gets there, so it only whispers.
    return source('waves', { x: lagoon.x + (p.x - lagoon.x) * r, z: lagoon.z + (p.z - lagoon.z) * r }, .5)
  }),
  ...Array.from({ length: 6 }, (_, i) => {
    const a = i / 6 * Math.PI * 2, p = { x: mysticLagoon.x + mysticLagoon.w * Math.cos(a), z: mysticLagoon.z + mysticLagoon.d * Math.sin(a) }, r = 1 / mysticLagoonAt(p.x, p.z)
    return source('waves', { x: mysticLagoon.x + (p.x - mysticLagoon.x) * r, z: mysticLagoon.z + (p.z - mysticLagoon.z) * r }, .45)
  }),
]
const running = [
  ...beds.flatMap(({ line, from }) => {
    let last = from
    return line.filter(p => p.s >= last && (last = p.s + 10)).map(p => source('brook', p, Math.min(1, .55 + .3 * p.half)))
  }),
  ...forestBrookLines.flatMap(line => line.filter((_, i) => i % 4 === 0).map(p => source('brook', p, .8))),
]
const falls = landings.map((p, k) => source('cascade', p, k < 2 ? 1 : .65))
const chapel = source('chapel', belfry), towerClock = source('clock', clockSpot), plazaFountain = source('fountain', fountainSpot)
const organ = source('carousel', carousel), motor = source('rides', wheel), sails = source('mill', mill)
const moored = boats.map(o => source('boat', o)), quay = source('harbour', boats[1]!)
const gulls = [source('gull', haunt), source('gull', boats[2]!)]
const strokes = [7, 12, 17, 20], ringing = 13.5, clockRinging = 9.5

// Trees by squares of 24 m: how much each one rustles, from where, and its tallest tree.
type Grove = { list: Tree[], leaves: Source, pines: Source, broad: number, sharp: number, bird: Source | undefined, top: number }
const square = 24, singers = ['sparrow', 'thrush', 'whistler', 'dove'] as const
// Tall enough to stand under.
const tall = 3

// What can be heard around the rider, without knowing how it sounds: that is up to src/audio.
export function createSoundscape(traffic: { cars: readonly Passing[] }, animals: { groups: readonly Herd[] }) {
  const sounds: Source[] = [], calm: Source[] = [], air: Air = { rain: 0, trees: 0, wood: 0, water: 0 }
  const groves = new Map<string, Grove>(), known = new Set<number>()
  function plant(tree: Tree) {
    if (tree.kind === 'bush' || tree.h < tall) return
    const i = Math.floor(tree.x / square), j = Math.floor(tree.z / square), key = i + ',' + j
    let grove = groves.get(key)
    if (!grove) groves.set(key, grove = { list: [], leaves: source('leaves', { x: i, z: j }), pines: source('pines', { x: i, z: j }), broad: 0, sharp: 0, bird: undefined, top: 0 })
    grove.list.push(tree)
    const [o, before] = tree.kind === 'pine' ? [grove.pines, grove.sharp] as const : [grove.leaves, grove.broad] as const, sum = before + tree.h
    o.x = before ? o.x + (tree.x - o.x) * tree.h / sum : tree.x
    o.z = before ? o.z + (tree.z - o.z) * tree.h / sum : tree.z
    if (tree.kind === 'pine') grove.sharp = sum
    else grove.broad = sum
    // One grove out of three has a bird, on its tallest tree; Bosque Misterioso is full of woodland song.
    const birdRate = mysticWood(tree.x, tree.z) > .25 ? .82 : .36
    if (tree.h > grove.top && chance(i, j) < birdRate) {
      grove.top = tree.h
      grove.bird = { ...source('', tree), id: 'bird ' + key, sound: singers[Math.floor(chance(i, j, 1) * singers.length)]! }
    }
  }
  for (const [x, z, h] of trees) plant({ x, z, h, kind: h < 8 ? 'aspen' : 'pine' })
  woods.forEach(plant)

  // Crickets by squares of 14 m, wherever there is grass.
  const meadow = new Map<string, Source | undefined>(), ripples = new Map<string, Source>()
  function cricket(i: number, j: number) {
    const key = i + ',' + j
    if (!meadow.has(key)) {
      const p = { x: (i + chance(i, j, 2)) * 14, z: (j + chance(i, j, 3)) * 14 }
      meadow.set(key, chance(i, j, 4) < .5 && p.z > -24 && terrain.surface(p) === 'offroad' && !waterAt(p) ? source('cricket', p) : undefined)
    }
    return meadow.get(key)
  }
  function ripple(i: number, j: number) {
    const key = i + ',' + j
    if (!ripples.has(key)) ripples.set(key, source('lapping', { x: (i + .2 + .6 * chance(i, j, 5)) * 12, z: (j + .2 + .6 * chance(i, j, 6)) * 12 }))
    return ripples.get(key)!
  }
  const afloat = (p: Point, margin = 0) => p.z < -100 ? inland(p.x, p.z) < -margin : p.z < offshore(p.x, 0) - margin || lagoonAt(p.x, p.z) < 1 - margin / 30 || mysticLagoonAt(p.x, p.z) < 1 - margin / 26
  const frogs = [
    ...animals.groups.filter(o => o.herd.species === 'frog').map(o => source('frog', o.herd)),
    ...pools.map(p => source('frog', p)), source('frog', brooks[0].at(-1)!),
  ]
  const sheep = animals.groups.filter(o => o.herd.species === 'sheep').map(({ herd, flock }) => ({ flock, from: source('flock', herd) }))
  const passing = traffic.cars.map((_, i): Source => ({ id: 'car ' + i, sound: 'car', x: 0, z: 0, level: 0, pitch: 1 }))

  // Everything that does not move, or hardly, a few times per second.
  function settle(rider: Point, { hour, night, rain }: Heavens, seconds: number, floor: Floor | undefined) {
    calm.length = 0
    const near = closest
    calm.push(...near(beach, rider, 3, 75), ...near(banks, rider, 3, 75), ...near(running, rider, 3, 34), ...near(falls, rider, 3, 115))
    if (afloat(rider)) {
      const i = Math.floor(rider.x / 12), j = Math.floor(rider.z / 12), list: Source[] = []
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const o = ripple(i + u, j + v); if (afloat(o, 1)) list.push(o) }
      calm.push(...near(list, rider, 3, 26))
    }
    for (const zone of zonesNear(rider, 62)) if (!known.has(zone.key)) {
      known.add(zone.key)
      zone.trees.forEach(plant)
    }
    // Gusts that cross the valley from west to east; clouds and rain bring more wind.
    const gust = (p: Point) => (.62 + .38 * Math.sin((p.x + .4 * p.z) / 38 - seconds * .42) * Math.sin(seconds * .13 + p.z / 90)) * (1 + .25 * rain)
    const i = Math.floor(rider.x / square), j = Math.floor(rider.z / square), wind: Source[] = [], birds: Source[] = []
    let shade = 0
    for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) {
      const grove = groves.get(i + u + ',' + (j + v))
      if (!grove) continue
      if (grove.bird) birds.push(grove.bird)
      if (Math.max(Math.abs(u), Math.abs(v)) > 2) continue
      for (const [o, sum] of [[grove.leaves, grove.broad], [grove.pines, grove.sharp]] as const) if (sum && away(o, rider) < 42) {
        o.level = Math.min(1, sum / 48) * gust(o)
        wind.push(o)
      }
      if (Math.max(Math.abs(u), Math.abs(v)) < 2) for (const tree of grove.list) shade += smooth(1 - away(tree, rider) / (1.4 + .26 * tree.h))
    }
    const loud = (o: Source) => o.level * (1 - away(o, rider) / 42) ** 2
    calm.push(...wind.sort((a, b) => loud(b) - loud(a)).slice(0, 6))
    // They wait for the light, and for a heavy shower to pass.
    const cheer = smooth((.45 - night) / .3) * smooth((.5 - rain) / .35)
    const inMystic = mysticWood(rider.x, rider.z) > .25
    if (cheer > .02) {
      for (const o of [...near(birds, rider, inMystic ? 5 : 3, inMystic ? 68 : 60), ...near(gulls, rider, 2, 150)]) { o.level = cheer; calm.push(o) }
    }
    const dark = smooth((night - .5) / .3)
    if (dark > .02) {
      const dry = dark * smooth((.2 - rain) / .15), grass: Source[] = []
      const a = Math.floor(rider.x / 14), b = Math.floor(rider.z / 14)
      if (dry > .02) for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const o = cricket(a + u, b + v); if (o) grass.push(o) }
      for (const o of near(grass, rider, 4, 34)) { o.level = dry; calm.push(o) }
      for (const o of near(frogs, rider, 2, 70)) { o.level = dark; calm.push(o) }
    }
    calm.push(...near([sails], rider, 1, 135), ...near(moored, rider, 2, 70), ...near([quay], rider, 1, 260), ...near([plazaFountain], rider, 1, 48))
    // The fair opens in the morning and closes at midnight.
    if (hour > 9) calm.push(...near([organ], rider, 1, 150), ...near([motor], rider, 1, 80))
    for (const { flock, from } of sheep) {
      from.x = flock.reduce((sum, o) => sum + o.x, 0) / flock.length
      from.z = flock.reduce((sum, o) => sum + o.z, 0) / flock.length
      if (away(from, rider) < 150) calm.push(from)
    }
    if (bell > 0) calm.push(chapel)
    if (clockBell > 0 && away(towerClock, rider) < 240) calm.push(towerClock)

    air.rain = rain
    air.trees = Math.min(1, shade)
    // Only the wooden pier resonates like planks under rain.
    air.wood = floor === 'wood' ? 1 : 0
    const beachDistance = rider.z < -100 ? inland(rider.x, rider.z) : rider.z - offshore(rider.x, 0)
    air.water = Math.max(smooth(1 - beachDistance / 14), smooth(1 - (lagoonAt(rider.x, rider.z) - 1) * 34 / 14), smooth(1 - (mysticLagoonAt(rider.x, rider.z) - 1) * 28 / 14), ...pools.map(p => smooth(1 - (away(p, rider) - p.r) / 8)))
  }

  let left = 0, before: number | undefined, bell = 0, clockBell = 0
  return {
    sounds: sounds as readonly Sounding[], air: air as Readonly<Air>,
    // Once per frame while the game runs.
    update(dt: number, seconds: number, rider: Rider, sky: Heavens, floor?: Floor) {
      bell = Math.max(0, bell - dt)
      clockBell = Math.max(0, clockBell - dt)
      // Only when time goes by on its own: choosing an hour in the menu rings nothing.
      const step = before === undefined ? 0 : sky.hour - before
      if (step > 0 && step < .3 && strokes.some(hour => before! < hour && sky.hour >= hour)) bell = ringing
      if (before !== undefined && ((step > 0 && step < .3 && Math.floor(sky.hour) > Math.floor(before)) || (before > 23.7 && sky.hour < .3))) clockBell = clockRinging
      before = sky.hour
      if ((left -= dt) <= 0) {
        left = Math.max(0, left + .2)
        settle(rider, sky, seconds, floor)
      }
      sounds.length = 0
      for (const o of calm) sounds.push(o)
      const vx = Math.sin(rider.yaw) * rider.speed, vz = -Math.cos(rider.yaw) * rider.speed
      traffic.cars.forEach(({ model: { position, rotation }, speed, special, type }, i) => {
        // The special ones have an engine of their own.
        const dx = position.x - rider.x, dz = position.z - rider.z, gap = Math.hypot(dx, dz)
        if (special || gap > 75) return
        const o = passing[i]!, closing = gap > .1 ? -((Math.sin(rotation.y) * speed - vx) * dx + (Math.cos(rotation.y) * speed - vz) * dz) / gap : 0
        o.x = position.x
        o.z = position.z
        o.level = Math.min(1, .3 + speed / 15)
        // Real cars go faster than these: what there is of the effect has to be drawn out to be noticed.
        o.pitch = (.76 + speed / 32) * (4.2 / type.length) ** .35 * (1 + 2.5 * closing / 343)
        sounds.push(o)
      })
    },
  }
}
