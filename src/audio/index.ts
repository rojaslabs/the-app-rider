import type { Bus } from '../core/bus'
import type { AudioPort, DriveFeedback, GameState } from '../core/contracts'
import { driveMix } from './mix'

export type Cue = 'bell' | 'rustle' | 'flutter' | 'clatter' | 'honk' | 'found' | 'splash' | 'wade' | 'gravel' | 'bleat' | 'moo' | 'cluck' | 'quack' | 'bark' | 'meow' | 'crack' | 'creak' | 'slosh' | 'coo' | 'toot' | 'rope' | 'smash' | 'groan'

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

  const chain = context.createBiquadFilter()
  chain.type = 'bandpass'
  chain.Q.value = 3
  const wheel = context.createGain()
  wheel.gain.value = 0
  breeze.connect(chain).connect(wheel).connect(master)
  const air = context.createBiquadFilter()
  air.type = 'highpass'
  air.frequency.value = 900
  const wind = context.createGain()
  wind.gain.value = 0
  breeze.connect(air).connect(wind).connect(master)
  function blip(frequency: number, gain: number, length: number, delay = 0) {
    const start = context.currentTime + delay
    const tone = context.createOscillator()
    tone.frequency.value = frequency
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(gain, start)
    envelope.gain.exponentialRampToValueAtTime(.001, start + length)
    tone.connect(envelope).connect(master)
    tone.start(start)
    tone.stop(start + length)
  }
  // Locked tyre: rough noise, brighter on asphalt than on loose ground.
  const grit = context.createBiquadFilter()
  grit.type = 'bandpass'
  grit.Q.value = 1.6
  const scrape = context.createGain()
  scrape.gain.value = 0
  breeze.connect(grit).connect(scrape).connect(master)
  function hiss(frequency: number, gain: number, length: number, delay = 0) {
    const start = context.currentTime + delay
    const source = context.createBufferSource()
    source.buffer = buffer
    const band = context.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = frequency
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(.0001, start)
    envelope.gain.linearRampToValueAtTime(gain, start + length * .2)
    envelope.gain.exponentialRampToValueAtTime(.001, start + length)
    source.connect(band).connect(envelope).connect(master)
    source.start(start, Math.random() * 3, length)
  }
  // An old engine close by: a low growl that stumbles a little on every turn.
  const motor = context.createOscillator(), cough = context.createOscillator(), growl = context.createBiquadFilter()
  const uneven = context.createGain(), engine = context.createGain()
  motor.type = 'sawtooth'
  cough.type = 'square'
  growl.frequency.value = 260
  uneven.gain.value = .35
  engine.gain.value = 0
  const throb = context.createGain()
  throb.gain.value = .65
  cough.connect(uneven).connect(throb.gain)
  motor.connect(growl).connect(throb).connect(engine).connect(master)
  motor.start()
  cough.start()
  // Rain: a soft wash plus the patter of single drops.
  const wash = context.createBiquadFilter()
  wash.type = 'highpass'
  wash.frequency.value = 1700
  const shower = context.createGain()
  shower.gain.value = 0
  breeze.connect(wash).connect(shower).connect(master)
  let nextDrop = 0, nextChirp = 0
  let quiet = 0
  let nextTick = 0
  let lastFlow = 0
  let lastSpeed = -1
  let lastLoad = -1
  let lastSurface = ''
  return {
    mute(value: boolean) {
      master.gain.setTargetAtTime(value ? 0 : .22, context.currentTime, .02)
    },
    update(state: GameState, feedback?: DriveFeedback) {
      const speed = Math.round(Math.abs(state.pose.speed) * 5) / 5
      const load = feedback?.braking ? -1 : Math.round((feedback?.effort ?? 0) * 20) / 20
      const surface = feedback?.surface ?? 'street'
      const mix = driveMix(speed, feedback)
      const now = context.currentTime
      if (mix.ticks && state.pose.speed > 0 && now >= nextTick) {
        blip(2400, .045, .018)
        nextTick = now + 1 / mix.ticks
      }
      const skid = feedback?.skid ?? 0
      grit.frequency.setTargetAtTime(surface === 'street' ? 1500 + 900 * skid : 620, now, .03)
      scrape.gain.setTargetAtTime(skid * (surface === 'street' ? .5 : .75), now, .02)
      if (feedback?.bump && now > quiet) {
        // A dull knock from the frame plus the rattle of the parcel.
        blip(74, .2 + .5 * feedback.bump, .13)
        hiss(1900, .16 * feedback.bump, .07, .02)
        quiet = now + .14
      }
      const flow = feedback?.flow ?? 0
      if (flow > lastFlow) blip(520 + flow * 130, .12, .18)
      lastFlow = flow
      if (lastSpeed === speed && lastLoad === load && lastSurface === surface) return
      lastSurface = surface
      lastSpeed = speed
      lastLoad = load
      wind.gain.setTargetAtTime(mix.wind, now, .12)
      chain.frequency.setTargetAtTime(mix.band, now, .06)
      wheel.gain.setTargetAtTime(mix.wheel, now, .05)
    },
    // `near` 0..1, speed in m/s and how hard it works, 0..1.
    engine(near: number, speed: number, effort: number) {
      const now = context.currentTime, turns = 34 + 4.2 * speed + 14 * effort
      engine.gain.setTargetAtTime(near * (.3 + .3 * effort), now, .15)
      motor.frequency.setTargetAtTime(turns, now, .2)
      cough.frequency.setTargetAtTime(turns / 4, now, .2)
      growl.frequency.setTargetAtTime(190 + 22 * speed + 220 * effort, now, .2)
    },
    // Rain and the crickets of a dry night.
    ambience(rain: number, night: number) {
      const now = context.currentTime
      shower.gain.setTargetAtTime(rain * .34, now, .6)
      if (rain > .15 && now > nextDrop) {
        blip(900 + Math.random() * 1700, .03 * rain, .03)
        nextDrop = now + (.05 + Math.random() * .16) / rain
      }
      if (night > .6 && rain < .1 && now > nextChirp) {
        const pitch = 4100 + Math.random() * 500
        for (let i = 0; i < 4; i++) blip(pitch, .02, .035, i * .055)
        nextChirp = now + .7 + Math.random() * 1.3
      }
    },
    cue(kind: Cue, strength: number) {
      if (kind === 'bell') for (const [delay, level] of [[0, .3], [.13, .22]] as const) {
        for (const [ratio, share, length] of [[1, 1, 1.1], [2.76, .42, .6], [5.4, .18, .25]] as const)
          blip(1865 * ratio, level * share, length, delay)
      }
      else if (kind === 'rustle') hiss(3400 + Math.random() * 1500, Math.min(.42, .07 + strength * .05), .2)
      else if (kind === 'clatter') for (const [i, delay] of [0, .16, .27].entries()) {
        blip(210 - i * 24, .34 * strength / (i + 1), .07, delay)
        hiss(1300, .3 * strength / (i + 1), .06, delay)
      }
      else if (kind === 'splash') {
        // The plunge, then the drops coming back down.
        hiss(620, .75 * strength, .3)
        hiss(2300, .5 * strength, .42, .03)
        for (let i = 0; i < 5; i++) blip(700 + Math.random() * 1300, .05 * strength, .05, .16 + i * .055)
      }
      else if (kind === 'gravel') {
        // Stones clicking against each other and against the rim.
        for (let i = 0; i < Math.min(4, 1 + strength); i++) blip(2300 + Math.random() * 2900, .05 + .05 * Math.random(), .018, Math.random() * .07)
        hiss(3100 + Math.random() * 900, Math.min(.2, .06 + .03 * strength), .06)
      }
      // A bleat is one note that trembles.
      else if (kind === 'bleat') for (let i = 0; i < 9; i++) blip(395 + 36 * (i % 2) + 40 * strength - i * 5, .1 * (1 - i / 11), .07, i * .052)
      else if (kind === 'moo') for (let i = 0; i < 16; i++) { const t = i / 15; blip((118 + 44 * Math.sin(Math.PI * t) + 14 * strength) * (1 + .01 * (i % 2)), .16 * Math.sin(Math.PI * (t * .9 + .05)), .12, i * .058); blip(262 + 90 * Math.sin(Math.PI * t), .035, .1, i * .058) }
      else if (kind === 'cluck') for (let i = 0; i < 3; i++) { blip(720 + 260 * strength + (i === 2 ? 240 : 0), .07, .045, i * .14); hiss(1900, .04, .03, i * .14) }
      else if (kind === 'quack') for (let i = 0; i < 2 + Math.round(strength); i++) for (let k = 0; k < 3; k++) blip(330 - k * 34 + 60 * strength, .08, .05, i * .19 + k * .032)
      else if (kind === 'crack') { for (let i = 0; i < 7; i++) blip(2100 + Math.random() * 2600, .14, .05, i * .035 * (1 + Math.random())); hiss(3600, .3, .16); blip(140, .3, .12) }
      else if (kind === 'creak') for (let i = 0; i < 6; i++) blip(210 + i * 13, .07, .03, i * .045)
      else if (kind === 'slosh') { hiss(420, .34, .22); hiss(760, .2, .26, .1); blip(180, .08, .16, .05) }
      else if (kind === 'coo') for (let i = 0; i < 3; i++) blip(430 - i * 46, .08, .2, i * .17)
      else if (kind === 'meow') for (let i = 0; i < 13; i++) { const t = i / 12; blip((470 + 330 * Math.sin(Math.PI * t ** .7) + 90 * strength) * (1 + .012 * (i % 2)), .075 * Math.sin(Math.PI * (t * .9 + .06)), .07, i * .034) }
      else if (kind === 'bark') for (const delay of strength > .5 ? [0, .24] : [0]) { hiss(900, .2, .07, delay); blip(300 + 90 * strength, .2, .06, delay); blip(210 + 60 * strength, .16, .09, delay + .035) }
      else if (kind === 'wade') hiss(800 + Math.random() * 900, .1 + .26 * strength, .2)
      else if (kind === 'honk') for (const delay of [0, .2]) for (const pitch of [392, 494]) blip(pitch, .13, .16, delay)
      // One short, slightly hoarse note, once the driver has heard the bell.
      else if (kind === 'toot') for (let i = 0; i < 9; i++) for (const [pitch, level] of [[311, .13], [233, .1], [622, .03]] as const) blip(pitch * (i ? 1 : .94), level, .07, .32 + i * .026)
      // Fibres stretching, and the tug at the end.
      else if (kind === 'rope') { for (let i = 0; i < 8; i++) blip(150 + i * 17, .08, .035, i * .028); hiss(1100, .22, .14, .1); blip(88, .24, .12, .2) }
      // Old wood giving way: a dull blow, dry cracks and the planks coming down one by one.
      else if (kind === 'smash') {
        blip(96, .42 * strength, .2)
        hiss(480, .5 * strength, .16)
        for (let i = 0; i < 8; i++) { const at = i * .022 * (1 + Math.random()); hiss(1300 + Math.random() * 1700, .4 * strength / (1 + i * .3), .035, at); blip(320 + Math.random() * 420, .13, .035, at) }
        for (let i = 0; i < 6; i++) { const at = .5 + i * .1 + Math.random() * .08, soft = 1 - i / 8; blip(150 + Math.random() * 110, .17 * soft * strength, .07, at); hiss(900 + Math.random() * 500, .13 * soft * strength, .05, at) }
      }
      // The hinges complain and the planks knock against each other.
      else if (kind === 'groan') {
        blip(118, .3 * strength, .12)
        for (let i = 0; i < 15; i++) blip(168 + 62 * Math.sin(i * .42) + Math.random() * 9, .075 * strength * (1 - i / 17), .045, .05 + i * .036)
        for (const [i, at] of [.04, .2, .37].entries()) hiss(820, .2 * strength / (i + 1), .05, at)
      }
      else if (kind === 'found') for (const [i, pitch] of [587, 740, 880, 1175].entries()) blip(pitch, .2, .5, i * .09)
      else for (let i = 0; i < 9; i++) hiss(900 + i * 70, .34 - i * .032, .06, i * .075)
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

export function createAudio(bus: Bus): AudioPort & {
  update(state: GameState, feedback?: DriveFeedback): void
  cue(kind: Cue, strength?: number): void
  engine(near: number, speed: number, effort: number): void
  ambience(rain: number, night: number): void
} {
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
    ambience(rain, night) { sound?.ambience(rain, night) },
    cue(kind, strength = 1) { sound?.cue(kind, strength) },
    engine(near, speed, effort) { sound?.engine(near, speed, effort) },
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
