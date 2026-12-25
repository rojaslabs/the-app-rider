import { expect, it } from 'vitest'
import { beatAt, pitchOf, sing, strikeUp, trio } from '../data/trio'

it('is written in whole bars of three beats, for the hands of three people', () => {
  expect(trio.beats % 3).toBe(0)
  expect(trio.beats * 60 / trio.tempo).toBeGreaterThan(120) // long enough not to tire
  for (const [name, notes] of Object.entries(trio.parts)) {
    expect(notes.length, name).toBeGreaterThan(100)
    notes.forEach(([at, pitch, length, level], i) => {
      const where = `${name} ${at}`
      expect(at, where).toBeGreaterThanOrEqual(notes[i - 1]?.[0] ?? 0)
      expect(at + length, where).toBeLessThanOrEqual(trio.end + 3)
      expect(length, where).toBeGreaterThan(0)
      expect(level, where).toBeGreaterThan(0)
      expect(level, where).toBeLessThanOrEqual(1.2)
      // Low notes for the bass, and nothing shrill.
      expect(pitch, where).toBeGreaterThanOrEqual(name === 'bass' ? -30 : -20)
      expect(pitch, where).toBeLessThanOrEqual(name === 'bass' ? -5 : 12)
    })
  }
  // Nobody has more than four notes to start at once.
  for (const notes of Object.values(trio.parts)) for (const [at] of notes) expect(notes.filter(note => note[0] === at).length).toBeLessThanOrEqual(4)
})

it('reads bars, and keeps the time from the moment they begin', () => {
  expect(pitchOf('A4')).toBe(0)
  expect(pitchOf('Bb4')).toBe(1)
  expect(pitchOf('C5')).toBe(3)
  expect(sing('A4:2 -:1 | C5:3', 1, 6).map(([at, pitch, length]) => [at, pitch, length])).toEqual([[6, 0, 2], [9, 3, 3]])
  strikeUp(100)
  expect(beatAt(100)).toBe(0)
  expect(beatAt(100 + 60 / trio.tempo)).toBeCloseTo(1, 9)
  expect(beatAt(100 + trio.beats * 60 / trio.tempo + .001)).toBeLessThan(.01)
  strikeUp(0)
})
