import { expect, it } from 'vitest'
import { createDirector, songFor, type Scene } from './director'
import { joins } from './player'
import { songs, type SongId } from './songs'

const noon: Scene = { hour: 13, night: 0, rain: 0, speed: 5, orders: 2, party: 900 }
// A player that takes `closing` seconds to end a phrase.
function stage(closing = 8) {
  let playing: SongId | undefined, left = Infinity, now = 0
  const log: { id: SongId, at: number, end: number }[] = []
  const player = {
    start(id: SongId) { playing = id; left = Infinity; log.push({ id, at: now, end: Infinity }) },
    finish() { left = Math.min(left, closing) }, feed() { /* Nothing to write. */ }, follow() { /* Nor to change. */ },
    get playing() { return playing }, get ending() { return left < Infinity },
  }
  const director = createDirector(player, () => .5)
  return { log, director, player, ride(seconds: number, scene: Partial<Scene> = {}, alone = true) {
    for (let t = 0; t < seconds; t += .1) { now += .1; left -= .1; if (playing && left <= 0) { playing = undefined; log.at(-1)!.end = now } director.update(.1, { ...noon, ...scene }, alone) }
  } }
}

it('has a song for every hour, for the rain and for where people dance', () => {
  expect([3, 7, 13, 18, 22].map(hour => songFor({ ...noon, hour }))).toEqual(['lamps', 'return', 'bossa', 'dusk', 'lamps'])
  for (const hour of [7, 13, 22]) expect(songFor({ ...noon, hour, rain: .8 })).toBe('rain')
  expect(songFor({ ...noon, party: 80 })).toBe('waltz')
  // A drizzle that comes and goes, or a street at the edge of the fair, do not change the song every time.
  expect(songFor({ ...noon, rain: .25 })).toBe('bossa')
  expect(songFor({ ...noon, rain: .25 }, 'rain')).toBe('rain')
  expect(songFor({ ...noon, party: 240 }, 'waltz')).toBe('waltz')
})

it('leaves silence between songs and never plays the same one twice in a row', () => {
  const { log, ride } = stage()
  ride(1200)
  expect(log.length).toBeGreaterThan(5)
  expect(log[0]!.at).toBeLessThan(8)
  log.slice(1).forEach(({ id, at }, i) => {
    const { id: before, at: from, end } = log[i]!
    expect(id).not.toBe(before)
    expect(end - from).toBeGreaterThan(100)
    expect(end - from).toBeLessThan(150)
    expect(at - end).toBeGreaterThan(30)
    expect(at - end).toBeLessThan(80)
  })
  expect(log.filter(({ id }) => id === 'bossa').length).toBeGreaterThanOrEqual(log.length / 2 - 1)
})

it('lets a song go on for a while when the rain begins, and then plays the one of the rain', () => {
  const { log, ride } = stage()
  ride(20)
  ride(20, { rain: 1 })
  expect(log).toHaveLength(1)
  ride(60, { rain: 1 })
  expect(log.map(({ id }) => id)).toEqual(['bossa', 'rain'])
  expect(log[0]!.end - log[0]!.at).toBeLessThan(65)
})

it('waits while others play close by', () => {
  const { log, ride } = stage()
  ride(60, { party: 20 }, false)
  expect(log).toHaveLength(0)
  ride(60, { party: 20 })
  expect(log[0]!.id).toBe('waltz')
})

it('celebrates a delivery with the waltz', () => {
  const { log, ride, director } = stage()
  ride(1)
  director.cheer()
  ride(5)
  expect(log.map(({ id }) => id)).toEqual(['waltz'])
})

it('plays a little when its volume is chosen in the silence, and nothing more over a song', () => {
  const { log, ride, director } = stage(3)
  ride(1)
  director.taste()
  director.taste()
  expect(log).toHaveLength(1)
  ride(5)
  expect(log[0]!.end).toBeLessThan(6)
  ride(30)
  expect(log).toHaveLength(2)
})

it('adds instruments with the pace and the deliveries, and always has one', () => {
  for (const song of songs) {
    const heard = (pace: number, orders: number, night = 0) => song.layers.filter((_, i) => joins(song, i, { pace, orders, night })).length
    expect(heard(0, 0), song.id).toBeGreaterThan(0)
    expect(heard(1, 9), song.id).toBe(song.layers.length)
    expect(heard(1, 9), song.id).toBeGreaterThan(heard(0, 9))
    expect(heard(0, 0, 1), song.id).toBeGreaterThan(0)
  }
})
