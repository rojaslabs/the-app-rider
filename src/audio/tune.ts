import type { Voices } from './voices'

// A melody as data: [beat, semitones from the A of 440 Hz, beats it lasts, loudness].
export type Note = readonly [at: number, pitch: number, length: number, level?: number]
export type Tune = Readonly<{
  tempo: number // beats per minute
  beats: number // until it starts again, silence included
  parts: readonly Readonly<{ play: (voices: Voices, hertz: number, seconds: number, level: number, delay: number) => void, notes: readonly Note[] }>[]
}>
export const hertz = (semitones: number) => 440 * 2 ** (semitones / 12)

// Follows the clock of the sound, so it neither drifts nor waits for the frames.
export function perform({ tempo, beats, parts }: Tune, voices: Voices, from = 0) {
  const beat = 60 / tempo, ahead = .2, notes = parts.flatMap(({ play, notes }) => notes.map(note => ({ play, note }))).sort((a, b) => a.note[0] - b.note[0])
  let start: number | undefined, next = 0
  return (now: number) => {
    start ??= now - from
    // After a long silence it goes on where the tune would be by now, without playing all it missed.
    const total = beats * beat, behind = Math.floor((now - start) / total)
    if (behind > 0) { start += behind * total; next = 0 }
    for (;;) {
      if (next === notes.length) { next = 0; start += total }
      const { play, note: [at, pitch, length, level = 1] } = notes[next]!, due = start + at * beat
      if (due > now + ahead) return
      next++
      if (due > now - .05) play(voices, hertz(pitch), length * beat, level, Math.max(0, due - now))
    }
  }
}
