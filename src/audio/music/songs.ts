import type { Band } from './band'

// The music of the valley: one tune of our own, dressed for each moment of the day.
export type Layer = Readonly<{
  name: string
  from: number // pace of the rider, 0..1, from which it joins in
  order?: number // deliveries it waits for
  pan: number
  dark?: boolean // rests at night
}>
// One bar: `at` turns beats into seconds, `loose` gives each note a loudness of its own.
export type Bar = Readonly<{ n: number, pass: number, at: (beat: number) => number, beat: number, band: Band, to: readonly AudioNode[], loose: (by: number) => number }>
export type Song = Readonly<{ id: SongId, beats: number, tempo: number, level: number, layers: readonly Layer[], play: (bar: Bar) => void }>
export type SongId = 'return' | 'bossa' | 'dusk' | 'lamps' | 'rain' | 'waltz'

type Chord = 'G' | 'Em' | 'C' | 'D' | 'Am' | 'Bm'
type Note = readonly [beat: number, pitch: number, beats: number]
const e4 = 64, f4 = 66, g4 = 67, a4 = 69, b4 = 71, c5 = 72, d5 = 74, e5 = 76, g5 = 79
// Sixteen bars, eight and eight.
const tune: readonly (readonly Note[])[] = [
  [[0, d5, 1.5], [1.5, b4, .5], [2, g4, 1], [3, a4, .5], [3.5, b4, .5]], [[0, b4, 2], [2.5, g4, .5], [3, a4, .5], [3.5, b4, .5]], [[0, c5, 1.5], [1.5, b4, .5], [2, a4, 1], [3, g4, 1]], [[0, a4, 2.8]],
  [[0, d5, 1.5], [1.5, b4, .5], [2, g4, 1], [3, b4, .5], [3.5, d5, .5]], [[0, e5, 2], [2.5, d5, .5], [3, b4, 1]], [[0, c5, 1], [1, b4, .5], [1.5, a4, .5], [2, a4, 1], [3, f4, 1]], [[0, g4, 2.8]],
  [[0, e5, 1.5], [1.5, d5, .5], [2, c5, 1], [3, e5, 1]], [[0, d5, 2], [2, b4, 1], [3, g4, 1]], [[0, c5, 1.5], [1.5, b4, .5], [2, a4, 1], [3, c5, 1]], [[0, b4, 2.8], [3.5, b4, .5]],
  [[0, e5, 1.5], [1.5, d5, .5], [2, c5, 1], [3, e5, 1]], [[0, d5, 1], [1, g5, 2], [3, d5, 1]], [[0, c5, 1], [1, b4, .5], [1.5, a4, .5], [2, a4, 1], [3, f4, 1]], [[0, g4, 2.8]],
]
// The same in three.
const turning: readonly (readonly Note[])[] = [
  [[0, d5, 1.5], [1.5, b4, .5], [2, g4, 1]], [[0, b4, 2], [2, a4, 1]], [[0, c5, 1.5], [1.5, b4, .5], [2, a4, 1]], [[0, a4, 2.6]], [[0, d5, 1.5], [1.5, b4, .5], [2, d5, 1]], [[0, e5, 2], [2, b4, 1]], [[0, c5, 1], [1, a4, 1], [2, f4, 1]], [[0, g4, 2.6]],
  [[0, e5, 1.5], [1.5, d5, .5], [2, c5, 1]], [[0, d5, 2], [2, b4, 1]], [[0, c5, 1.5], [1.5, b4, .5], [2, a4, 1]], [[0, b4, 2.6]], [[0, e5, 1], [1, d5, 1], [2, e5, 1]], [[0, g5, 2], [2, d5, 1]], [[0, c5, 1], [1, a4, 1], [2, f4, 1]], [[0, g4, 2.6]],
]
// And slower, in the minor, for the night.
const hushed: readonly (readonly Note[])[] = [
  [[0, b4, 2], [2, g4, 1], [3, a4, 1]], [[0, g4, 3]], [[0, d5, 2], [2, b4, 1], [3, g4, 1]], [[0, a4, 3]], [[0, b4, 1.5], [1.5, c5, .5], [2, b4, 1], [3, g4, 1]], [[0, e4, 2], [2, g4, 1], [3, a4, 1]], [[0, g4, 2], [2, e4, 2]], [[0, f4, 3]],
  [[0, e5, 2], [2, d5, 1], [3, b4, 1]], [[0, c5, 3]], [[0, d5, 2], [2, b4, 1], [3, g4, 1]], [[0, a4, 3]], [[0, b4, 1.5], [1.5, a4, .5], [2, g4, 1], [3, e4, 1]], [[0, a4, 2], [2, c5, 1], [3, b4, 1]], [[0, a4, 2], [2, f4, 2]], [[0, e4, 3]],
]
const road: readonly (readonly Chord[])[] = [['G'], ['Em'], ['C'], ['D'], ['G'], ['Em'], ['Am', 'D'], ['G'], ['C'], ['G'], ['Am'], ['Em'], ['C'], ['G'], ['Am', 'D'], ['G']]
const nightRoad: readonly Chord[] = ['Em', 'C', 'G', 'D', 'Em', 'Am', 'C', 'Bm', 'Em', 'C', 'G', 'D', 'Em', 'Am', 'D', 'Em']
// Chords as each instrument holds them: open on the guitar, close and jazzy, or in the middle.
const open: Record<Chord, readonly number[]> = { G: [43, 55, 59, 62, 67], Em: [40, 52, 55, 59, 64], C: [48, 55, 60, 64, 67], D: [50, 57, 62, 66, 69], Am: [45, 52, 57, 60, 64], Bm: [47, 54, 59, 62, 66] }
const close: Record<Chord, readonly number[]> = { G: [55, 59, 62, 66], Em: [55, 59, 62, 64], C: [55, 59, 60, 64], D: [57, 60, 62, 66], Am: [55, 57, 60, 64], Bm: [57, 59, 62, 66] }
const held: Record<Chord, readonly number[]> = { G: [59, 62, 67], Em: [59, 64, 67], C: [60, 64, 67], D: [57, 62, 66], Am: [57, 60, 64], Bm: [59, 62, 66] }
const low: Record<Chord, readonly [root: number, fifth: number]> = { G: [43, 50], Em: [40, 47], C: [48, 43], D: [50, 45], Am: [45, 52], Bm: [47, 42] }
const last = (n: number) => (n + 15) % 16

export const songs: readonly Song[] = [
  // Morning: a guitar alone at first, and one more instrument for each delivery.
  { id: 'return', beats: 4, tempo: 92, level: 1,
    layers: [{ name: 'Guitarra', from: 0, pan: -.2 }, { name: 'Silbido', from: .25, order: 1, pan: .15 }, { name: 'Contrabajo', from: .15, order: 2, pan: 0 }, { name: 'Acordeón', from: .45, order: 3, pan: .3 }, { name: 'Campanitas y escobillas', from: .7, order: 4, pan: -.35, dark: true }],
    play({ n, pass, at, beat, band, to, loose }) {
      const [guitar, whistle, bass, accordion, bells] = to as [AudioNode, AudioNode, AudioNode, AudioNode, AudioNode], list = road[n]!, long = 4 / list.length
      list.forEach((chord, h) => {
        const from = h * 2;
        (long === 4 ? [0, 2, 3, 1, 4, 2, 3, 1] : [0, 2, 3, 4]).forEach((k, i) => band.guitar(open[chord][k]!, at(from + i / 2), beat * (k ? 1.1 : 1.9), (i ? .62 : .85) * loose(.12), guitar))
        band.bass(low[chord][0], at(from), beat * 1.4, .9, bass)
        if (long === 4) band.bass(low[chord][1], at(2), beat, .6, bass)
        band.accordion(held[chord], at(from), long * beat, pass % 2 && n > 7 ? .8 : 1, accordion, .22)
      })
      if (pass % 2 === 0 || n > 7) for (const [b, m, l] of tune[n]!) band.whistle(m + 12, at(b), l * beat * .94, .85, whistle)
      else if (n % 4 === 1) [71, 74, 79].forEach((m, b) => band.whistle(m, at(b), beat * .8, .5, whistle))
      if (n % 2 || pass % 2) for (const [b, m] of tune[n]!.slice(0, 2)) band.bell(m + 12, at(b), 1.5, bells)
      if (n % 4 === 3) [74, 79, 83].forEach((m, i) => band.bell(m + 12, at(2 + i / 2), 1.1, bells))
      for (let i = 0; i < 8; i++) { const snap = i % 4 === 2; band.hush(at(i / 2), (snap ? .09 : i % 2 ? .025 : .04) * loose(.2), snap ? .2 : .07, snap ? 2600 : 5200, bells) }
    } },
  // Noon and afternoon: a bossa nova. The thumb of the guitar already walks, so the bass hardly shows.
  { id: 'bossa', beats: 4, tempo: 116, level: 1.1,
    layers: [{ name: 'Guitarra de bossa', from: 0, pan: -.15 }, { name: 'Bajo de bossa', from: .15, pan: 0 }, { name: 'Flauta silbada', from: .25, pan: .15 }, { name: 'Piano eléctrico', from: .5, pan: .3 }, { name: 'Clave y shaker', from: .65, pan: -.3, dark: true }],
    play({ n, pass, at, beat, band, to, loose }) {
      const [guitar, bass, flute, piano, clave] = to as [AudioNode, AudioNode, AudioNode, AudioNode, AudioNode], list = road[n]!, chord = (b: number) => b >= 4 ? road[(n + 1) % 16]![0]! : list[b >= 2 && list.length > 1 ? 1 : 0]!
      // The beat of João Gilberto's guitar: the chord falls between the beats, and before the next bar.
      for (const b of n % 2 ? [1, 2.5, 3.5] : [0, 1.5, 3]) close[chord(b === 3.5 ? 4 : b)].forEach((m, i) => band.guitar(m, at(b) + i * .007, beat * (b === 3.5 ? .9 : .62), (b === 1.5 || b === 3.5 ? .44 : .36) * loose(.12), guitar))
      for (const b of [0, 2]) band.guitar(low[chord(b)][b && list.length < 2 ? 1 : 0], at(b), beat * 1.3, .4 * loose(.1), guitar)
      for (const [b, v, l] of [[0, .85, 1.2], [1.5, .4, .4], [2, .7, 1.2], [3.5, .4, .4]] as const) band.bass(low[chord(b === 3.5 ? 4 : b)][(b === 1.5 || b === 2) && list.length < 2 ? 1 : 0], at(b), beat * l, v, bass)
      // Long notes come in half a beat early, as whoever sings them would.
      const early = (bar: number) => { const [b, , l] = tune[last(bar)]!.at(-1)!; return b + l <= 4 && b <= 3 && l >= 1 }
      if (pass % 2 === 0 || n > 7) {
        for (const [b, m, l] of tune[n]!) if (b || !early(n)) band.whistle(m, at(b), l * beat * .92, .8, flute)
        if (early((n + 1) % 16)) { const [, m, l] = tune[(n + 1) % 16]![0]!; band.whistle(m, at(3.5), (l + .5) * beat * .92, .8, flute) }
      } else if (n % 4 === 3) [74, 78, 81].forEach((m, i) => band.whistle(m, at(1 + i / 2), beat * .45, .5, flute))
      if (n % 2) close[chord(0)].slice(1).forEach((m, i) => band.piano(m + 12, at(1.5) + i * .012, beat * 1.2, .5 * loose(.15), piano))
      if (pass % 2 && n < 8) for (const [b, m, l] of tune[n]!) band.piano(m + 12, at(b), beat * l, .5 * loose(.15), piano)
      for (const b of n % 2 ? [1, 2.5] : [0, 1.5, 3]) band.rim(at(b), 3, clave)
      for (let i = 0; i < 8; i++) band.hush(at(i / 2), (i % 2 ? .1 : .055) * loose(.2), .06, 6000, clave)
    } },
  // Sunset: electric piano over a soft cushion. It plays eight bars and lets eight go by.
  { id: 'dusk', beats: 4, tempo: 74, level: 1.5,
    layers: [{ name: 'Colchón', from: 0, pan: 0 }, { name: 'Piano eléctrico', from: .1, pan: -.15 }, { name: 'Bajo', from: .25, pan: 0 }, { name: 'Kalimba', from: .4, pan: .25 }, { name: 'Ritmo suave', from: .7, pan: 0, dark: true }],
    play({ n, pass, at, beat, band, to, loose }) {
      const [cushion, piano, bass, kalimba, beats] = to as [AudioNode, AudioNode, AudioNode, AudioNode, AudioNode], list = road[n]!, long = 4 / list.length
      list.forEach((chord, h) => {
        const from = h * long
        band.pad(close[chord], at(from), long * beat, 1, cushion)
        close[chord].forEach((m, i) => band.piano(m, at(from) + i * .018, beat * 1.4, .55 * loose(.15), piano))
        if (long === 4) close[chord].slice(1).forEach((m, i) => band.piano(m, at(2.5) + i * .014, beat * .9, .36 * loose(.15), piano))
        band.bass(low[chord][0], at(from), beat * 1.6, .8, bass)
      })
      if (pass % 2 ? n > 7 : n < 8) for (const [b, m] of tune[n]!) band.kalimba(m + (n > 7 ? 0 : 12), at(b), .8 * loose(.15), kalimba)
      band.thud(at(0), .8, beats)
      band.thud(at(2.5), .5, beats)
      for (const b of [1, 3]) band.hush(at(b), .1, .13, 1700, beats)
      for (let i = 0; i < 8; i++) band.hush(at(i / 2 + (i % 2 ? .08 : 0)), (i % 2 ? .02 : .032) * loose(.25), .05, 6000, beats)
    } },
  // Night: a slow guitar, a low clarinet and a bell here and there.
  { id: 'lamps', beats: 4, tempo: 60, level: 1.15,
    layers: [{ name: 'Guitarra lenta', from: 0, pan: -.15 }, { name: 'Clarinete grave', from: .15, pan: .2 }, { name: 'Colchón', from: .35, pan: 0 }, { name: 'Campanitas', from: .55, pan: -.35 }],
    play({ n, pass, at, beat, band, to, loose }) {
      const [guitar, clarinet, cushion, bells] = to as [AudioNode, AudioNode, AudioNode, AudioNode], chord = nightRoad[n]!
      ;[0, 1, 2, 3, 4, 3, 2, 1].forEach((k, i) => { if (i !== 7 || n % 2) band.guitar(open[chord][k]!, at(i / 2), beat * 1.9, (i ? .5 : .62) * loose(.14), guitar) })
      if (pass % 2 === 0 || n > 7) for (const [b, m, l] of hushed[n]!) band.clarinet(m - 12, at(b), l * beat * .95, .6, clarinet)
      band.pad(held[chord], at(0), 4 * beat, .8, cushion)
      if (n % 2) band.bell(hushed[n]![0]![1] + 12, at(1), 1.4, bells)
      if (n % 4 === 2) band.bell(held[chord][2]! + 12, at(3), 1, bells)
    } },
  // Rain: drops on a kalimba, over long chords.
  { id: 'rain', beats: 4, tempo: 84, level: 1.35,
    layers: [{ name: 'Gotas de kalimba', from: 0, pan: .2 }, { name: 'Colchón', from: 0, pan: 0 }, { name: 'Piano eléctrico', from: .2, pan: -.2 }, { name: 'Bajo', from: .35, pan: 0 }, { name: 'Clarinete', from: .5, pan: .1 }],
    play({ n, pass, at, beat, band, to, loose }) {
      const [drops, cushion, piano, bass, clarinet] = to as [AudioNode, AudioNode, AudioNode, AudioNode, AudioNode], bar = (n + 8) % 16, list = road[bar]!, long = 4 / list.length, chord = (b: number) => list[b >= 2 && list.length > 1 ? 1 : 0]!
      // Like rain on an awning: always the same chord, never the same drops.
      for (let i = 0; i < 8; i++) if (loose(1) > (i % 4 ? .75 : .2)) band.kalimba(held[chord(i / 2)][[0, 2, 1, 2, 0, 1, 2, 1][(i + n + pass) % 8]!]! + (i % 3 === 1 ? 24 : 12), at(i / 2), .55 * loose(.35), drops)
      list.forEach((c, h) => {
        band.pad(close[c], at(h * long), long * beat, 1, cushion)
        band.bass(low[c][0], at(h * long), beat * 1.5, .75, bass)
      })
      close[chord(0)].forEach((m, i) => band.piano(m, at(0) + i * .03, beat * 2, .42 * loose(.15), piano))
      if (pass % 2 === 0 ? n < 8 : n > 7) for (const [b, m, l] of tune[bar]!) band.clarinet(m, at(b), l * beat * .94, .6, clarinet)
      else if (n % 4 === 1) [83, 79, 74].forEach((m, i) => band.piano(m, at(2 + i / 2), beat, .4, piano))
    } },
  // The bandstand, the fair and every delivery: a waltz.
  { id: 'waltz', beats: 3, tempo: 138, level: 1,
    layers: [{ name: 'Acordeón', from: 0, pan: -.25 }, { name: 'Contrabajo', from: .15, pan: 0 }, { name: 'Clarinete', from: .3, pan: .2 }, { name: 'Guitarra', from: .55, pan: .35 }, { name: 'Campanitas y pandero', from: .75, pan: -.35, dark: true }],
    play({ n, pass, at, beat, band, to, loose }) {
      const [accordion, bass, clarinet, guitar, bells] = to as [AudioNode, AudioNode, AudioNode, AudioNode, AudioNode], chord = road[n]!.at(-1)!
      for (const b of [1, 2]) band.accordion(held[chord], at(b), beat * .55, 1.05 * loose(.12), accordion, .02)
      band.bass(low[chord][n % 2 as 0 | 1], at(0), beat, .9, bass)
      for (const [b, m, l] of turning[n]!) if (pass % 2 === 0 || n > 7) band.clarinet(m, at(b), l * beat * .92, .95, clarinet)
      else band.accordion([m, m + 12], at(b), l * beat * .92, 1.1, clarinet, .03)
      ;[1, 3, 2, 4, 3, 2].forEach((k, i) => band.guitar(open[chord][k]!, at(i / 2), beat, (i ? .42 : .6) * loose(.12), guitar))
      if (n % 2) for (const [b, m] of turning[n]!.slice(0, 2)) band.bell(m + 12, at(b), 1.4, bells)
      band.hush(at(1), .045, .07, 5600, bells)
      band.hush(at(2), .065, .09, 5600, bells)
    } },
]
