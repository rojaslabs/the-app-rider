import type { Ear, Sounding } from '../core/contracts'
import { performers } from './performers'
import type { Pool } from './pool'
import { createVoices, type Voices } from './voices'

// What makes the sound. `play` runs on every frame while somebody can hear it, with `near` from 0 to 1,
// and hands over whatever comes next a moment before it is due.
export type Performer = {
  full: number // metres up to which it sounds in full
  far: number // metres from which nothing is left of it
  begin(tools: Voices & { context: BaseAudioContext, out: AudioNode }): { play(now: number, near: number): void, end?(): void }
}

const smooth = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
// How loud, how much to the right (-1..1) and how bright something arrives.
export function hear(ear: Ear, { x, z, level = 1 }: Pick<Sounding, 'x' | 'z' | 'level'>, { full, far }: Pick<Performer, 'full' | 'far'>) {
  const dx = x - ear.x, dz = z - ear.z, away = Math.hypot(dx, dz), near = 1 - smooth((away - full) / (far - full))
  // Next to it there is no side; far away it never leaves the other ear in silence.
  const side = away > .01 ? (dx * Math.cos(ear.yaw) + dz * Math.sin(ear.yaw)) / away : 0
  return { near, gain: level * near ** 1.6, side: .8 * side * smooth(away / 6), bright: 900 + 9000 * near ** 1.5 }
}

export function createPlaces(context: BaseAudioContext, noise: AudioBuffer, destination: AudioNode, pool: Pool) {
  const playing = new Map<string, { out: GainNode, tone: BiquadFilterNode, pan: StereoPannerNode, act: ReturnType<Performer['begin']>, silent: number }>()
  function begin({ id, sound }: Sounding) {
    const out = context.createGain(), tone = context.createBiquadFilter(), pan = context.createStereoPanner()
    out.gain.value = 0
    tone.connect(out).connect(pan).connect(destination)
    const place = { out, tone, pan, silent: 0, act: performers[sound]!.begin({ ...createVoices(context, noise, tone, pool), context, out: tone }) }
    playing.set(id, place)
    return place
  }
  return {
    get playing() { return playing.size },
    // Once per frame, with everything that could be heard. What is missing fades away.
    update(ear: Ear, sources: readonly Sounding[]) {
      const now = context.currentTime, heard = new Set<string>()
      for (const source of sources) {
        const performer = performers[source.sound]
        if (!performer) continue
        const { near, gain, side, bright } = hear(ear, source, performer)
        if (gain < .001) continue
        heard.add(source.id)
        const known = playing.get(source.id), place = known ?? begin(source), pace = known ? .08 : .3
        place.silent = 0
        place.out.gain.setTargetAtTime(gain, now, pace)
        place.tone.frequency.setTargetAtTime(bright, now, pace)
        if (known) place.pan.pan.setTargetAtTime(side, now, pace)
        else place.pan.pan.value = side
        place.act.play(now, near)
      }
      for (const [id, place] of playing) if (!heard.has(id)) {
        place.out.gain.setTargetAtTime(0, now, .25)
        place.silent ||= now
        if (now - place.silent < 1.5) continue
        place.act.end?.()
        place.pan.disconnect()
        playing.delete(id)
      }
    },
  }
}
