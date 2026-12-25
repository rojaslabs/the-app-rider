// What the trio of the bandstand plays: a slow waltz of its own, written bar by bar. Whoever plays it and
// whoever draws the hands of the musicians read the same notes.
// [beat, semitones from the A of 440 Hz, beats it lasts, loudness]
export type Played = readonly [at: number, pitch: number, length: number, level: number]

const steps = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 } as const
export const pitchOf = (name: string) => steps[name[0] as keyof typeof steps] + (name[1] === 'b' ? -1 : name[1] === '#' ? 1 : 0) + 12 * (Number(name.at(-1)) - 4)
const bar = 3
// "A4:2 C5:1 | …": a note and its beats, with a dash for silence.
export const sing = (text: string, level: number, from = 0): Played[] => text.split('|').flatMap((line, i) => {
  let at = from + i * bar
  return line.trim().split(/\s+/).flatMap(word => {
    const [name, beats] = word.split(':') as [string, string], start = at
    at += Number(beats)
    return name === '-' ? [] : [[start, pitchOf(name), Number(beats), level * (start % bar ? .88 : 1)] as const]
  })
})

// Root and fifth for the double bass, and four strings of the guitar from low to high.
const chords = {
  F: ['F2', 'C3', 'F3', 'A3', 'C4', 'F4'], Fa: ['A2', 'F2', 'F3', 'A3', 'C4', 'F4'], F7: ['F2', 'C3', 'F3', 'A3', 'C4', 'Eb4'], Bb: ['Bb2', 'F2', 'F3', 'Bb3', 'D4', 'F4'],
  Gm: ['G2', 'D3', 'G3', 'Bb3', 'D4', 'G4'], C: ['C3', 'G2', 'G3', 'C4', 'E4', 'G4'], C7: ['C3', 'G2', 'G3', 'Bb3', 'C4', 'E4'], Dm: ['D3', 'A2', 'F3', 'A3', 'D4', 'F4'],
  D7: ['D3', 'A2', 'F#3', 'A3', 'C4', 'D4'], Am: ['A2', 'E2', 'E3', 'A3', 'C4', 'E4'],
} as const
type Chord = keyof typeof chords
const tones = (name: Chord) => chords[name].map(pitchOf) as [number, number, number, number, number, number]
type Hand = 'roll' | 'chords' | 'ring' | 'rest'

// The guitar underneath: a chord undone string by string, two soft chords after the first beat, or one left to ring.
function strum(name: Chord, hand: Hand, at: number, level: number): Played[] {
  const [, , low, second, third, high] = tones(name)
  if (hand === 'rest') return []
  if (hand === 'roll') return ([[0, low, 1], [.5, second, .72], [1, third, .8], [1.5, high, .86], [2, third, .72], [2.5, second, .62]] as const).map(([t, pitch, loud]) => [at + t, pitch, 1.4, level * loud])
  if (hand === 'ring') return [low, second, third, high].map((pitch, i) => [at + i * .09, pitch, 2.8, level * (.95 - i * .08)])
  return [1, 2].flatMap(beat => [second, third, high].map((pitch, i): Played => [at + beat + i * .035, pitch, .8, level * (beat > 1 ? .56 : .7)]))
}
// The bass leans on the root, answers with the fifth every other bar and walks towards the next chord.
function pluck(name: Chord, next: Chord | undefined, i: number, at: number): Played[] {
  const [root, fifth] = tones(name), goal = next && tones(next)[0]
  if (goal === undefined || i % 4 === 1) return [[at, root, 2.7, 1]]
  if (i % 2 === 0) return [[at, root, 1.9, 1], [at + 2, fifth, .95, .7]]
  return goal === root ? [[at, root, 2.7, 1]] : [[at, root, 1.9, 1], [at + 2, goal + (goal > root ? -2 : 2), .95, .66]]
}

const verse = 'F Fa Bb Bb Gm C7 F F Dm Dm Gm Gm Bb C7 F F', turn = 'Bb C7 Am Dm Gm C7 F F7 Bb C7 Am D7 Gm C7 F F', solo = 'Dm Dm Am Am Bb F Gm C7 Dm C Bb F Gm C7 F F'
const first = `A4:2 C5:1 | D5:1.5 C5:.5 A4:1 | Bb4:2 D5:1 | C5:3 | Bb4:1 A4:1 G4:1 | G4:1.5 A4:.5 Bb4:1 | A4:3 | -:1 F4:1 G4:1 |
  A4:2 D5:1 | F5:1.5 E5:.5 D5:1 | D5:1 C5:1 Bb4:1 | G4:2 -:1 | Bb4:1 D5:1 C5:1 | Bb4:1 G4:1 E4:1 | F4:3 | -:3`
const again = `A4:1 C5:1 D5:1 | C5:2 A4:1 | Bb4:1 C5:.5 D5:.5 F5:1 | D5:2 -:1 | G4:1 Bb4:1 D5:1 | C5:1.5 Bb4:.5 G4:1 | A4:1 G4:.5 A4:.5 C5:1 | A4:2 -:1 |
  D5:1 E5:1 F5:1 | E5:.5 D5:.5 A4:2 | Bb4:1.5 A4:.5 G4:1 | D5:3 | D5:1 C5:1 Bb4:1 | A4:.5 Bb4:.5 G4:1 E4:1 | F4:3 | -:3`
const bridge = `D5:1.5 C5:.5 D5:1 | E5:2 C5:1 | C5:1 D5:.5 C5:.5 A4:1 | A4:3 | Bb4:1.5 A4:.5 Bb4:1 | C5:1 Bb4:1 G4:1 | A4:2 F4:1 | -:3 |
  F5:1.5 E5:.5 D5:1 | E5:1 C5:2 | C5:1 E5:1 D5:.5 C5:.5 | C5:1 A4:1 F#4:1 | G4:1.5 A4:.5 Bb4:1 | D5:1 C5:1 Bb4:1 | A4:3 | -:3`
const strings = `D4:.5 F4:.5 A4:1 D5:1 | C5:.5 A4:.5 F4:2 | E4:.5 A4:.5 C5:1 E5:1 | D5:.5 C5:.5 A4:2 | D5:1 Bb4:.5 F4:.5 D4:1 | C5:1 A4:.5 F4:.5 C4:1 | Bb4:.5 G4:.5 D4:1 G4:1 | E4:1 G4:.5 Bb4:.5 C5:1 |
  F5:1 D5:.5 A4:.5 F4:1 | E5:1 C5:.5 G4:.5 E4:1 | D5:1 Bb4:.5 F4:.5 D4:1 | A4:.5 Bb4:.5 C5:2 | Bb4:1 A4:.5 G4:.5 D4:1 | G4:.5 E4:.5 C4:1 Bb3:1 | A3:.5 C4:.5 F4:2 | A4:.5 C5:.5 F5:2`
const pad = 'F4:3 | F4:3 | E4:3 | E4:3 | D4:3 | C4:3 | D4:3 | E4:3 | F4:3 | E4:3 | D4:3 | C4:3 | D4:3 | E4:3 | F4:3 | -:3'

// A second voice of the accordion below the first: the closest note of the chord a third away at least.
const below = (song: readonly Played[], names: readonly Chord[], from: number): Played[] => song.map(([at, pitch, length, level]) => {
  const own = tones(names[Math.floor((at - from) / bar)]!).slice(2).flatMap(tone => [tone - 12, tone, tone + 12])
  return [at, Math.max(...own.filter(tone => tone <= pitch - 3)), length, level * .55]
})

const accordion: Played[] = [], guitar: Played[] = [], bass: Played[] = []
let bars = 0
function part(names: string, hand: (i: number) => Hand, { song, lead, level = 1, duet = false, soft = .8 }: { song?: string, lead?: string, level?: number, duet?: boolean, soft?: number }) {
  const list = names.split(' ') as Chord[], from = bars * bar
  const tune = song ? sing(song, level, from) : []
  accordion.push(...tune, ...duet ? below(tune, list, from) : [])
  list.forEach((name, i) => {
    guitar.push(...strum(name, hand(i), from + i * bar, soft))
    if (bars || i > 1) bass.push(...pluck(name, list[i + 1], i, from + i * bar))
  })
  if (lead) guitar.push(...sing(lead, 1, from))
  bars += list.length
}
const closing = (i: number, usual: Hand): Hand => i % 8 === 7 ? 'ring' : usual
part('F F Bb C7', () => 'roll', {})
part(verse, i => closing(i, 'chords'), { song: first })
part(verse, i => closing(i, 'roll'), { song: again })
part(turn, i => closing(i, i < 8 ? 'roll' : 'chords'), { song: bridge })
part(solo, () => 'rest', { song: pad, level: .42, lead: strings })
part(verse, i => closing(i, 'roll'), { song: again, duet: true, soft: .74 })
part('Bb F', () => 'ring', { song: 'D5:3 | A4:3', level: .8, duet: true })
const byTime = (a: Played, b: Played) => a[0] - b[0]

export const trio = {
  tempo: 88, // beats per minute
  end: bars * bar, // the last chord dies away
  beats: (bars + 5) * bar, // and it starts again, once everybody has clapped
  parts: { accordion: accordion.sort(byTime), guitar: guitar.sort(byTime), bass: bass.sort(byTime) },
} as const
// When they last began, by the clock of the page. Whoever draws them says so, and the sound follows.
let began = 0
export const strikeUp = (seconds: number) => { began = seconds }
// Where the tune is, in beats, at a moment of that clock.
export const beatAt = (seconds: number) => Math.max(0, seconds - began) * trio.tempo / 60 % trio.beats
