import { expect, it, vi } from 'vitest'
import { icecream } from './icecream'
import { perform } from './tune'
import type { Voices } from './voices'

it('plays a whole round softly, with a breath before the next one', () => {
  const { tempo, beats, parts } = icecream, last = Math.max(...parts.flatMap(o => o.notes.map(([at, , length]) => at + length)))
  // Three beats to the bar, and four bars of silence.
  expect(beats % 3).toBe(0)
  expect(beats - last).toBeGreaterThanOrEqual(12)
  for (const { notes } of parts) notes.slice(1).forEach(([at], i) => { expect(at).toBeGreaterThan(notes[i]![0]) })
  const blip = vi.fn<Voices['blip']>(), play = perform(icecream, { blip } as unknown as Voices)
  for (let t = 0; t < beats * 60 / tempo - .3; t += 1 / 60) play(t)
  const [melody, low] = parts as [typeof parts[number], typeof parts[number]]
  expect(blip).toHaveBeenCalledTimes(melody.notes.length * 2 + low.notes.length)
  for (const [hertz, gain] of blip.mock.calls) {
    expect(gain).toBeLessThanOrEqual(.2)
    expect(hertz).toBeGreaterThan(200)
    // Nothing shrill: what is high is only a hint.
    if (hertz > 2200) expect(gain).toBeLessThan(.03)
  }
})
