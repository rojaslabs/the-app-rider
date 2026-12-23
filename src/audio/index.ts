import type { Bus } from '../core/bus'
import type { AudioPort, DriveFeedback, GameState } from '../core/contracts'
import { driveMix } from './mix'

function synth(context: AudioContext) {
  const master = context.createGain()
  master.connect(context.destination)
  const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const breeze = context.createBufferSource()
  breeze.buffer = buffer
  breeze.loop = true
  const filter = context.createBiquadFilter()
  filter.frequency.value = 450
  const wave = context.createOscillator()
  wave.frequency.value = .13
  const depth = context.createGain()
  depth.gain.value = 120
  wave.connect(depth).connect(filter.frequency)
  breeze.connect(filter).connect(master)
  wave.start()
  breeze.start()

  const motor = context.createOscillator()
  motor.type = 'triangle'
  const volume = context.createGain()
  volume.gain.value = 0
  motor.connect(volume).connect(master)
  motor.start()
  const chain = context.createBiquadFilter()
  chain.type = 'bandpass'
  chain.Q.value = 3
  const wheel = context.createGain()
  wheel.gain.value = 0
  breeze.connect(chain).connect(wheel).connect(master)
  let lastSpeed = -1
  let lastLoad = -1
  let lastVehicle = ''
  let lastSurface = ''
  return {
    mute(value: boolean) {
      master.gain.setTargetAtTime(value ? 0 : .22, context.currentTime, .02)
    },
    update(state: GameState, feedback?: DriveFeedback) {
      const speed = Math.round(Math.abs(state.pose.speed) * 5) / 5
      const load = feedback?.braking ? -1 : Math.round((feedback?.effort ?? 0) * 20) / 20
      const surface = feedback?.surface ?? 'street'
      if (lastSpeed === speed && lastLoad === load && lastVehicle === state.vehicle && lastSurface === surface) return
      lastSurface = surface
      lastSpeed = speed
      lastLoad = load
      lastVehicle = state.vehicle
      const mix = driveMix(state.vehicle, speed, feedback)
      const now = context.currentTime
      motor.frequency.setTargetAtTime(mix.pitch, now, .09)
      volume.gain.setTargetAtTime(mix.engine, now, .07)
      chain.frequency.setTargetAtTime(mix.band, now, .06)
      wheel.gain.setTargetAtTime(mix.wheel, now, .05)
    },
    play(...notes: number[]) {
      notes.forEach((frequency, i) => {
        const start = context.currentTime + i * .14
        const tone = context.createOscillator()
        tone.frequency.value = frequency
        const envelope = context.createGain()
        envelope.gain.setValueAtTime(0, start)
        envelope.gain.linearRampToValueAtTime(.32, start + .012)
        envelope.gain.exponentialRampToValueAtTime(.001, start + .64)
        tone.connect(envelope).connect(master)
        tone.start(start)
        tone.stop(start + .65)
      })
    },
  }
}

export function createAudio(bus: Bus): AudioPort & { update(state: GameState, feedback?: DriveFeedback): void } {
  let context: AudioContext | undefined
  let sound: ReturnType<typeof synth> | undefined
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
    bus.on('dayEnd', () => sound?.play(784, 659, 523)),
  ]
  return {
    async unlock() {
      if (disposed || !window.AudioContext) return
      if (!context) {
        context = new AudioContext()
        sound = synth(context)
        sound.mute(muted)
      }
      if (context.state === 'suspended') await context.resume()
    },
    update(state, feedback) { sound?.update(state, feedback) },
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
