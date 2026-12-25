import { beatAt, trio } from '../data/trio'
import type { Performer } from './places'
import { perform, type Tune } from './tune'

// How each instrument answers to a note. Harmonics from the first up, and a tone that opens with the
// note and closes as it dies.
type Timbre = {
  harmonics: readonly number[]
  gain: number
  pair?: number // cents between two reeds that sound together
  bright: readonly [from: number, to: number, within: number] // hertz above the note, and seconds
  attack: number
  fade?: number // seconds in which a plucked string loses two thirds; what is blown holds on
  side: number
}
const timbres: Record<keyof typeof trio.parts, Timbre> = {
  accordion: { harmonics: [1, .5, .34, .13, .1, .05, .03], gain: .088, pair: 7, bright: [900, 1250, .25], attack: .075, side: .05 },
  guitar: { harmonics: [1, .62, .3, .2, .06, .07, .03, .02], gain: .16, bright: [2100, 260, .28], attack: .005, fade: .62, side: .34 },
  // Felt more than heard, under the other two.
  bass: { harmonics: [1, .5, .18, .05], gain: .13, bright: [420, 150, .26], attack: .014, fade: .8, side: -.3 },
}

// The three of them, each a little to its side, heard from the same place.
export const bandstand: Performer = {
  full: 9, far: 112,
  begin({ context, out, pool }) {
    let loudness = 1
    const parts = Object.entries(timbres).map(([name, { harmonics, gain, pair, bright: [open, shut, within], attack, fade, side }]) => {
      const wave = context.createPeriodicWave(new Float32Array(harmonics.length + 1), Float32Array.from([0, ...harmonics])), seat = context.createStereoPanner()
      seat.pan.value = side
      seat.connect(out)
      function play(_: unknown, pitch: number, seconds: number, level: number, delay: number) {
        // Nobody plays two notes exactly alike.
        const start = context.currentTime + delay + (fade ? .012 * Math.random() : 0), loud = gain * level * (.92 + .16 * Math.random()), held = Math.max(attack, seconds * .94)
        const end = start + (fade ? Math.min(held, fade * 3) + .12 : held + .22)
        if (!pool.admit(context.currentTime, start, end, loud * loudness)) return
        const tone = context.createBiquadFilter(), envelope = context.createGain(), { gain: volume } = envelope
        const reeds = (pair ? [-pair / 2, pair / 2] : [0]).map(cents => {
          const reed = context.createOscillator()
          reed.setPeriodicWave(wave)
          reed.frequency.value = pitch
          reed.detune.value = cents
          reed.connect(tone)
          reed.start(start)
          reed.stop(end)
          return reed
        })
        tone.Q.value = .4
        tone.frequency.setValueAtTime(pitch + open, start)
        tone.frequency.exponentialRampToValueAtTime(pitch + shut, start + within)
        volume.value = 0
        volume.setValueAtTime(0, start)
        volume.linearRampToValueAtTime(loud, start + attack)
        if (fade) volume.setTargetAtTime(0, start + attack, fade)
        // The bellows swell a little and let go before the next note.
        else volume.linearRampToValueAtTime(loud * 1.12, start + Math.max(attack + .01, held * .6))
        volume.setTargetAtTime(0, start + (fade ? Math.min(held, fade * 3) : held), fade ? .035 : .06)
        tone.connect(envelope).connect(seat)
        reeds[0]!.onended = () => envelope.disconnect()
        pool.add({ start, end, loud: loud * loudness, stop(at) {
          volume.cancelScheduledValues(at)
          volume.setTargetAtTime(0, at, .01)
          for (const reed of reeds) reed.stop(Math.max(at, start) + .06)
        } })
      }
      return { seat, play, notes: trio.parts[name as keyof typeof trio.parts] }
    })
    // Whoever draws the musicians counts the beats by the clock of the page, so the sound does too. A clock
    // that has nothing to do with the page starts from the first bar.
    const live = 'baseLatency' in context, beat = 60 / trio.tempo, total = trio.beats * beat, tune: Tune = { tempo: trio.tempo, beats: trio.beats, parts }
    let from = 0, since = 0, step: ReturnType<typeof perform> | undefined
    return {
      play(now, near) {
        const at = live ? beatAt(performance.now() / 1000) * beat : now % total, drift = ((at - from - now + since) % total + 1.5 * total) % total - total / 2
        loudness = Math.max(.05, near)
        // They began again, or one of the two clocks stopped for a while.
        if (!step || Math.abs(drift) > .15) {
          from = at
          since = now
          step = perform(tune, {} as never, at)
        }
        step(now)
      },
      end() { for (const { seat } of parts) seat.disconnect() },
    }
  },
}

// Hands clapping without hurry, each pair with its own sound.
export const applause: Performer = {
  full: 7, far: 60,
  begin({ context, hiss }) {
    const hands = Array.from({ length: 6 }, (_, i) => ({ next: 0, pace: .29 + .035 * i, pitch: 820 + 130 * ((i * 5) % 6) }))
    return {
      play(now) {
        for (const pair of hands) if (context.currentTime >= pair.next) {
          hiss(pair.pitch * (.94 + .12 * Math.random()), .1 + .05 * Math.random(), .045, .1 * Math.random(), 1.6)
          pair.next = now + pair.pace * (.85 + .3 * Math.random())
        }
      },
    }
  },
}
