import type { Bus } from '../core/bus'
import type { AudioPort, DriveFeedback, Ear, GameState, Point, Sounding } from '../core/contracts'
import type { Scene } from './music/director'
import type { Shower } from './rain'
import { createSynth, type Cue } from './synth'
import { createVolumes, type Volumes } from './volumes'

export type { Cue }

export function createAudio(bus: Bus): AudioPort & {
  update(state: GameState, feedback?: DriveFeedback, wet?: number): void
  cue(kind: Cue, strength?: number, at?: Point): void
  engine(near: number, speed: number, effort: number, pitch?: number): void
  ambience(shower?: Shower): void
  // What the music goes by.
  score(scene: Scene): void
  // What the menu shows and changes. `sample` lets the new volume be heard.
  volumes: { readonly now: Readonly<Volumes>, set(name: keyof Volumes, value: number): void, sample(name: keyof Volumes): void }
  surround(ear: Ear, sources: readonly Sounding[]): void
} {
  let context: AudioContext | undefined
  let sound: ReturnType<typeof createSynth> | undefined
  let muted = false
  const { now, set } = createVolumes()
  let disposed = false
  function mute(event: Event) {
    muted = (event as CustomEvent<boolean>).detail
    sound?.mute(muted)
  }
  document.addEventListener('rider-mute', mute)
  // Nobody is looking: the frames stop, and the loops would go on by themselves.
  const hush = () => { sound?.mute(muted || document.hidden) }
  document.addEventListener('visibilitychange', hush)
  const off = [
    bus.on('collision', () => sound?.play(110)),
    bus.on('delivered', () => { sound?.play(523, 659, 784, 1047); sound?.cheer() }),
  ]
  return {
    async unlock() {
      if (disposed || !window.AudioContext) return
      if (!context) {
        context = new AudioContext()
        sound = createSynth(context)
        sound.mute(muted)
        sound.volume(now)
      }
      if (context.state === 'suspended') await context.resume()
    },
    update(state, feedback, wet) { sound?.update(state, feedback, wet) },
    ambience(shower) { sound?.ambience(shower) },
    score(scene) { sound?.score(scene) },
    volumes: { now, set(name, value) { set(name, value); sound?.volume(now) }, sample(name) { sound?.sample(name) } },
    surround(ear, sources) { sound?.surround(ear, sources) },
    cue(kind, strength = 1, at) { sound?.cue(kind, strength, at) },
    engine(near, speed, effort, pitch) { sound?.engine(near, speed, effort, pitch) },
    dispose() {
      disposed = true
      off.forEach(remove => remove())
      document.removeEventListener('rider-mute', mute)
      document.removeEventListener('visibilitychange', hush)
      sound = undefined
      void context?.close()
      context = undefined
    },
  }
}
