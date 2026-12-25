import type { Ear, Point, Sounding } from '../core/contracts'
import type { Drops } from './noise'
import { performers } from './performers'
import type { Pool } from './pool'
import { createVoices, type Voices } from './voices'

export type Tools = Voices & {
  context: BaseAudioContext, out: AudioNode
  // Endless loops: noise, from an even hiss (0) to crackles (1), and tiny notes scattered at random.
  noise(grain: number): AudioBuffer, scatter(drops: Drops): AudioBuffer
}
// What makes the sound. `play` runs on every frame while somebody can hear it, with `near` from 0 to 1,
// and hands over whatever comes next a moment before it is due.
export type Performer = {
  full: number // metres up to which it sounds in full
  far: number // metres from which nothing is left of it
  begin(tools: Tools): { play(now: number, near: number, source: Sounding): void, end?(): void }
}

const smooth = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
// How loud, how much to the right (-1..1) and how bright something arrives.
export function hear(ear: Ear, { x, z, level = 1 }: Pick<Sounding, 'x' | 'z' | 'level'>, { full, far }: Pick<Performer, 'full' | 'far'>) {
  const dx = x - ear.x, dz = z - ear.z, away = Math.hypot(dx, dz), near = 1 - smooth((away - full) / (far - full))
  // Next to it there is no side; far away it never leaves the other ear in silence.
  const side = away > .01 ? (dx * Math.cos(ear.yaw) + dz * Math.sin(ear.yaw)) / away : 0
  return { near, gain: level * near ** 1.6, side: .8 * side * smooth(away / 6), bright: 900 + 9000 * near ** 1.5 }
}

type Place = { out: GainNode, tone: BiquadFilterNode, pan: StereoPannerNode, act?: ReturnType<Performer['begin']>, silent: number, seen: number, gain: number, side: number, bright: number }

export function createPlaces(context: BaseAudioContext, buffers: Pick<Tools, 'noise' | 'scatter'> & { hiss: AudioBuffer }, destination: AudioNode, pool: Pool) {
  const playing = new Map<string, Place>()
  let round = 0, ear: Ear = { x: 0, z: 0, yaw: 0 }
  function chain(): Place {
    const out = context.createGain(), tone = context.createBiquadFilter(), pan = context.createStereoPanner()
    out.gain.value = 0
    tone.connect(out).connect(pan).connect(destination)
    return { out, tone, pan, silent: 0, seen: 0, gain: 0, side: 0, bright: 0 }
  }
  function begin({ id, sound }: Sounding, gain: number) {
    const place = chain(), { tone } = place, { noise, scatter } = buffers
    place.gain = gain
    place.act = performers[sound]!.begin({ ...createVoices(context, buffers.hiss, tone, pool, () => place.gain), context, out: tone, noise, scatter })
    playing.set(id, place)
    return place
  }
  // For sounds that are over in a moment, a few places taken in turns.
  const spots: { place: Place, voices: Voices }[] = []
  let turn = 0
  return {
    get playing() { return playing.size },
    // Voices for something short that happens somewhere, once.
    spot(at: Point, reach: Pick<Performer, 'full' | 'far'>) {
      const { gain, side, bright } = hear(ear, at, reach), now = context.currentTime
      if (!spots[turn]) {
        const place = chain()
        spots[turn] = { place, voices: createVoices(context, buffers.hiss, place.tone, pool, () => place.gain) }
      }
      const { place, voices } = spots[turn]!
      turn = (turn + 1) % 5
      place.gain = gain
      place.out.gain.setValueAtTime(gain, now)
      place.tone.frequency.setValueAtTime(bright, now)
      place.pan.pan.setValueAtTime(side, now)
      return voices
    },
    // Once per frame, with everything that could be heard. What is missing fades away.
    update(from: Ear, sources: readonly Sounding[]) {
      const now = context.currentTime
      ear = from
      round++
      for (const source of sources) {
        const performer = performers[source.sound]
        if (!performer) continue
        const { near, gain, side, bright } = hear(ear, source, performer)
        if (gain < .001) continue
        const known = playing.get(source.id), place = known ?? begin(source, gain), pace = known ? .08 : .3
        place.seen = round
        place.silent = 0
        // Most of them hardly change from one frame to the next.
        if (!known || Math.abs(gain - place.gain) > .01 * place.gain) place.out.gain.setTargetAtTime(place.gain = gain, now, pace)
        if (!known || Math.abs(bright - place.bright) > 40) place.tone.frequency.setTargetAtTime(place.bright = bright, now, pace)
        if (!known) place.pan.pan.value = place.side = side
        else if (Math.abs(side - place.side) > .01) place.pan.pan.setTargetAtTime(place.side = side, now, pace)
        place.act!.play(now, near, source)
      }
      for (const [id, place] of playing) if (place.seen !== round) {
        if (!place.silent) {
          place.silent = now || 1e-6
          place.out.gain.setTargetAtTime(place.gain = 0, now, .25)
        }
        if (now - place.silent < 1.5) continue
        place.act!.end?.()
        place.pan.disconnect()
        playing.delete(id)
      }
    },
  }
}
