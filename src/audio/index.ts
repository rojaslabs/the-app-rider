import type { Bus } from '../core/bus'
import type { AudioPort, DriveFeedback, Ear, GameState, Sounding } from '../core/contracts'
import { createSynth, type Cue } from './synth'

export type { Cue }

export function createAudio(bus: Bus): AudioPort & {
  update(state: GameState, feedback?: DriveFeedback, wet?: number): void
  cue(kind: Cue, strength?: number): void
  engine(near: number, speed: number, effort: number, pitch?: number): void
  ambience(rain: number, night: number): void
  surround(ear: Ear, sources: readonly Sounding[]): void
} {
  let context: AudioContext | undefined
  let sound: ReturnType<typeof createSynth> | undefined
  let muted = false
  let disposed = false
  function mute(event: Event) {
    muted = (event as CustomEvent<boolean>).detail
    sound?.mute(muted)
  }
  document.addEventListener('rider-mute', mute)
  const off = [
    bus.on('collision', () => sound?.play(110)),
    bus.on('delivered', () => sound?.play(523, 659, 784, 1047)),
  ]
  return {
    async unlock() {
      if (disposed || !window.AudioContext) return
      if (!context) {
        context = new AudioContext()
        sound = createSynth(context)
        sound.mute(muted)
      }
      if (context.state === 'suspended') await context.resume()
    },
    update(state, feedback, wet) { sound?.update(state, feedback, wet) },
    ambience(rain, night) { sound?.ambience(rain, night) },
    surround(ear, sources) { sound?.surround(ear, sources) },
    cue(kind, strength = 1) { sound?.cue(kind, strength) },
    engine(near, speed, effort, pitch) { sound?.engine(near, speed, effort, pitch) },
    dispose() {
      disposed = true
      off.forEach(remove => remove())
      document.removeEventListener('rider-mute', mute)
      sound = undefined
      void context?.close()
      context = undefined
    },
  }
}
