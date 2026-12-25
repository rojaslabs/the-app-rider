import type { DriveFeedback, Ear, Footing, GameState, Sounding } from '../core/contracts'
import { createGround } from './ground'
import { driveMix } from './mix'
import { createNoise } from './noise'
import { createPlaces } from './places'
import { createVoices } from './voices'

export type Cue = 'bell' | 'rustle' | 'flutter' | 'clatter' | 'honk' | 'found' | 'splash' | 'wade' | 'gravel' | 'bleat' | 'moo' | 'cluck' | 'quack' | 'bark' | 'meow' | 'crack' | 'creak' | 'slosh' | 'coo' | 'toot' | 'rope' | 'smash' | 'groan'

const still: { front: Footing, rear: Footing } = { front: { floor: 'asphalt' }, rear: { floor: 'asphalt' } }

const settled = .599 // measured: what is left of a quiet sound after the compressor
// Holds back the peaks when a shower, an engine and a skid meet, and lets everything else through as it is.
function limiter(context: BaseAudioContext) {
  const press = context.createDynamicsCompressor(), even = context.createGain(), edge = context.createWaveShaper()
  Object.entries({ threshold: -12, knee: 10, ratio: 12, attack: .003, release: .16 }).forEach(([name, value]) => { press[name as 'knee'].value = value })
  // A compressor raises its output by itself: this takes the same amount away.
  even.gain.value = settled
  // Nothing goes past the edge, not even the first milliseconds of a blow.
  edge.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < .7 ? a : .7 + .28 * Math.tanh((a - .7) / .28)) })
  press.connect(even).connect(edge).connect(context.destination)
  return press
}
// Everything that can be heard, made on the spot. It also runs on an OfflineAudioContext.
export function createSynth(context: BaseAudioContext) {
  const master = context.createGain(), effects = context.createGain(), ambient = context.createGain()
  // Both groups carry two channels, whatever is played into them.
  for (const group of [effects, ambient]) {
    group.channelCount = 2
    group.channelCountMode = 'explicit'
    group.connect(master)
  }
  master.gain.value = .22
  master.connect(limiter(context))
  const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const { blip, hiss, strike, pool } = createVoices(context, buffer, effects)
  // Drops and crickets are not in the way of anything else.
  const nature = createVoices(context, buffer, ambient, pool)
  const ground = createGround(context, createNoise(context), { blip, hiss, strike, pool }, effects)
  const places = createPlaces(context, buffer, ambient, pool)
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
  // Far in the background: it must not cover what the tyres have to say.
  const lull = context.createGain()
  lull.gain.value = .13
  breeze.connect(filter).connect(lull).connect(ambient)
  wave.start()
  breeze.start()

  const chain = context.createBiquadFilter()
  chain.type = 'bandpass'
  chain.Q.value = 3
  const wheel = context.createGain()
  wheel.gain.value = 0
  breeze.connect(chain).connect(wheel).connect(effects)
  const air = context.createBiquadFilter()
  air.type = 'bandpass'
  air.frequency.value = 620
  air.Q.value = .5
  const wind = context.createGain()
  wind.gain.value = 0
  breeze.connect(air).connect(wind).connect(effects)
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
  motor.connect(growl).connect(throb).connect(engine).connect(effects)
  motor.start()
  cough.start()
  // Rain: a soft wash plus the patter of single drops.
  const wash = context.createBiquadFilter()
  // Round drops on leaves and roofs, not the hiss of an empty channel.
  wash.type = 'bandpass'
  wash.frequency.value = 1150
  wash.Q.value = .45
  const shower = context.createGain()
  shower.gain.value = 0
  breeze.connect(wash).connect(shower).connect(ambient)
  let nextDrop = 0, nextChirp = 0
  let quiet = 0
  let nextTick = 0
  let lastFlow = 0
  let under = still, only = false, flying = false
  let lastSpeed = -1
  let lastLoad = -1
  return {
    pool, ground,
    // Leaves nothing but the ground, to compare floors with each other.
    solo(alone: boolean) {
      only = alone
      ambient.gain.setTargetAtTime(alone ? 0 : 1, context.currentTime, .02)
      wind.gain.setTargetAtTime(0, context.currentTime, .02)
      lastSpeed = -1
    },
    mute(value: boolean) {
      master.gain.setTargetAtTime(value ? 0 : .22, context.currentTime, .02)
    },
    // `wet` from 0 to 1 is not another floor: it changes how every one of them sounds.
    update(state: GameState, feedback?: DriveFeedback, wet = 0) {
      const pace = Math.abs(state.pose.speed), speed = Math.round(pace * 5) / 5
      const load = feedback?.braking ? -1 : Math.round((feedback?.effort ?? 0) * 20) / 20
      const mix = driveMix(speed, feedback)
      const now = context.currentTime
      under = feedback?.floor ?? under
      // Joints and stones go by the metres ridden, so this one runs on every frame.
      const aloft = feedback?.air !== undefined
      if (feedback?.landed) ground.land(feedback.landed)
      if (aloft && !flying) hiss(760, .1, .12)
      flying = aloft
      ground.update({ ...under, wet, speed: aloft ? 0 : pace, travelled: feedback?.travelled ?? 0, corner: feedback?.corner ?? 0, skid: feedback?.skid ?? 0, braking: !!feedback?.braking })
      if (mix.ticks && state.pose.speed > 0 && now >= nextTick) {
        blip(2400, .045, .018)
        nextTick = now + 1 / mix.ticks
      }
      if (feedback?.bump && now > quiet) {
        // A dull knock from the frame plus the rattle of the parcel.
        blip(74, .2 + .5 * feedback.bump, .13)
        hiss(1900, .16 * feedback.bump, .07, .02)
        quiet = now + .14
      }
      const flow = feedback?.flow ?? 0
      if (flow > lastFlow) blip(520 + flow * 130, .12, .18)
      lastFlow = flow
      if (lastSpeed === speed && lastLoad === load) return
      lastSpeed = speed
      lastLoad = load
      wind.gain.setTargetAtTime(only ? 0 : mix.wind, now, .12)
      chain.frequency.setTargetAtTime(mix.band, now, .06)
      wheel.gain.setTargetAtTime(mix.wheel, now, .05)
    },
    // `near` 0..1, speed in m/s, how hard it works, 0..1, and how high it sounds next to a pickup.
    engine(near: number, speed: number, effort: number, pitch = 1) {
      const now = context.currentTime, turns = pitch * (34 + 4.2 * speed + 14 * effort)
      engine.gain.setTargetAtTime(near * (.3 + .3 * effort), now, .15)
      motor.frequency.setTargetAtTime(turns, now, .2)
      cough.frequency.setTargetAtTime(turns / 4, now, .2)
      growl.frequency.setTargetAtTime((190 + 22 * speed + 220 * effort) * Math.sqrt(pitch), now, .2)
    },
    // Everything with a place of its own, once per frame.
    surround(ear: Ear, sources: readonly Sounding[]) { places.update(ear, sources) },
    // Rain and the crickets of a dry night.
    ambience(rain: number, night: number) {
      const now = context.currentTime
      shower.gain.setTargetAtTime(rain * .2, now, .6)
      if (rain > .15 && now > nextDrop) {
        nature.blip(900 + Math.random() * 1700, .03 * rain, .03)
        nextDrop = now + (.05 + Math.random() * .16) / rain
      }
      if (night > .6 && rain < .1 && now > nextChirp) {
        const pitch = 4100 + Math.random() * 500
        for (let i = 0; i < 4; i++) nature.blip(pitch, .02, .035, i * .055)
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
        hiss(480, .42 * strength, .32)
        hiss(1300, .2 * strength, .42, .03)
        for (let i = 0; i < 5; i++) blip(700 + Math.random() * 1300, .05 * strength, .05, .16 + i * .055)
      }
      else if (kind === 'gravel') {
        // Stones clicking against each other and against the rim.
        for (let i = 0; i < Math.min(4, 1 + strength); i++) blip(1400 + Math.random() * 1500, .02 + .025 * Math.random(), .02, Math.random() * .07)
        hiss(1700 + Math.random() * 600, Math.min(.09, .025 + .014 * strength), .06)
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
      else if (kind === 'wade') hiss(480 + Math.random() * 420, .05 + .12 * strength, .24)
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
        tone.connect(envelope).connect(effects)
        tone.start(start)
        tone.stop(start + .65)
      })
    },
  }
}
