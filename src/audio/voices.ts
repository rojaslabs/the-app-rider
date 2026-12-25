import type { Hit } from './floors'
import { createPool } from './pool'

type Style = { gain?: number, pitch?: number, delay?: number }
type Song = { delay?: number, attack?: number, release?: number, shape?: OscillatorType, tremble?: readonly [rate: number, share: number] }

// Short sounds, never more at once than the pool allows. For the surroundings, `arriving` tells which
// share of their loudness reaches the rider.
export function createVoices(context: BaseAudioContext, noise: AudioBuffer, out: AudioNode, pool = createPool(), arriving?: () => number) {
  function play(source: OscillatorNode | AudioBufferSourceNode, last: AudioNode, gain: number, length: number, delay: number, shape: (level: AudioParam, start: number) => void) {
    const now = context.currentTime, start = now + delay, end = start + length
    const loud = gain * (arriving?.() ?? 1), guest = !!arriving
    if (!pool.admit(now, start, end, loud, guest)) return
    const envelope = context.createGain()
    envelope.gain.value = 0
    shape(envelope.gain, start)
    last.connect(envelope).connect(out)
    if (source instanceof AudioBufferSourceNode) source.start(start, Math.random() * (noise.duration - length))
    else source.start(start)
    source.stop(end)
    source.onended = () => envelope.disconnect()
    pool.add({ start, end, loud, guest, stop(at) {
      // Fades from where it is; Firefox cannot, and starts again from its peak.
      const level = envelope.gain as AudioParam & { cancelAndHoldAtTime?(at: number): void }
      if (level.cancelAndHoldAtTime) level.cancelAndHoldAtTime(at)
      else level.cancelScheduledValues(at)
      envelope.gain.setTargetAtTime(0, at, .004)
      source.stop(Math.max(at, start) + .03)
    } })
  }
  function blip(frequency: number, gain: number, length: number, delay = 0, to = frequency) {
    const tone = context.createOscillator(), start = context.currentTime + delay
    tone.frequency.value = frequency
    if (to !== frequency) {
      tone.frequency.setValueAtTime(frequency, start)
      tone.frequency.exponentialRampToValueAtTime(to, start + length)
    }
    play(tone, tone, gain, length, delay, (level, start) => {
      level.setValueAtTime(gain, start)
      level.exponentialRampToValueAtTime(.001, start + length)
    })
  }
  function hiss(frequency: number, gain: number, length: number, delay = 0, q = 1) {
    const source = context.createBufferSource(), band = context.createBiquadFilter()
    source.buffer = noise
    band.type = 'bandpass'
    band.frequency.value = frequency
    band.Q.value = q
    source.connect(band)
    play(source, band, gain, length, delay, (level, start) => {
      level.setValueAtTime(.0001, start)
      level.linearRampToValueAtTime(gain, start + length * .2)
      level.exponentialRampToValueAtTime(.001, start + length)
    })
  }
  // A note that swells and dies away through the pitches of its path, [seconds, Hz]. `tremble` makes it
  // waver: times per second and share of the pitch.
  function sing(path: readonly (readonly [at: number, hz: number])[], gain: number, length: number, { delay = 0, attack = .02, release = .06, shape = 'sine', tremble }: Song = {}) {
    const tone = context.createOscillator(), start = context.currentTime + delay, waver = tremble && context.createOscillator()
    tone.type = shape
    tone.frequency.setValueAtTime(path[0]![1], start)
    for (const [at, hz] of path.slice(1)) tone.frequency.linearRampToValueAtTime(hz, start + at)
    if (waver) {
      const depth = context.createGain()
      waver.frequency.value = tremble[0]
      depth.gain.value = tremble[1] * path[0]![1]
      waver.connect(depth).connect(tone.frequency)
      waver.start(start)
      waver.stop(start + length)
    }
    play(tone, tone, gain, length, delay, (level, start) => {
      level.setValueAtTime(0, start)
      level.linearRampToValueAtTime(gain, start + Math.min(attack, length * .5))
      level.setValueAtTime(gain, start + Math.max(attack, length - release))
      level.linearRampToValueAtTime(0, start + length)
    })
  }
  // A knock described as data, never twice exactly alike.
  function strike({ tones = [], noise: puff, echo }: Hit, { gain = 1, pitch = 1, delay = 0 }: Style = {}) {
    for (const [after, share] of echo ? [[0, 1], echo] as const : [[0, 1]] as const) {
      const level = gain * share * (.8 + .4 * Math.random()), tune = pitch * (.95 + .1 * Math.random())
      for (const [from, to, loud, length] of tones) blip(from * tune, loud * level, length, delay + after, to * tune)
      if (puff) hiss(puff[0] * tune, puff[2] * level, puff[3], delay + after, puff[1])
    }
  }
  return { blip, hiss, sing, strike, pool }
}
export type Voices = ReturnType<typeof createVoices>
