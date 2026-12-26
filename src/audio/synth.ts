import type { DriveFeedback, Ear, Footing, GameState, Point, Sounding } from '../core/contracts'
import { createBike } from './bike'
import { createGround } from './ground'
import { createDirector, type Scene } from './music/director'
import { createPlayer } from './music/player'
import { createAlbum } from './music/album'
import { createNoise, createScatter } from './noise'
import { performers } from './performers'
import { createPlaces } from './places'
import { createRain, type Shower } from './rain'
import { createVoices } from './voices'
import { loudness, usual, type Volumes } from './volumes'

export type Cue = 'bell' | 'rustle' | 'flutter' | 'clatter' | 'honk' | 'found' | 'splash' | 'wade' | 'gravel' | 'bleat' | 'moo' | 'cluck' | 'quack' | 'bark' | 'meow' | 'crack' | 'creak' | 'slosh' | 'coo' | 'toot' | 'rope' | 'smash' | 'groan' | 'carillon'

const still: { front: Footing, rear: Footing } = { front: { floor: 'asphalt' }, rear: { floor: 'asphalt' } }
const roughness = { street: .15, trail: .6, offroad: 1 } as const
// What can be heard on its own, to compare sounds with each other.
export type Part = 'ground' | 'bike' | 'weather' | 'places' | 'music'
// Those who play a tune of their own: ours makes room for them.
const players = ['carousel', 'bandstand', 'icecream'].map(name => ({ name, ...performers[name]! }))
// How far a cue with a place of its own can be heard.
const reach = { full: 5, far: 75 }

const scored = .65 // measured: the music stays under the tyres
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
  const master = context.createGain(), effects = context.createGain(), ambient = context.createGain(), music = context.createGain()
  // The groups carry two channels, whatever is played into them.
  for (const group of [effects, ambient, music]) {
    group.channelCount = 2
    group.channelCountMode = 'explicit'
    group.connect(master)
  }
  master.gain.value = .22
  master.connect(limiter(context))
  const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const parts = { ground: context.createGain(), bike: context.createGain(), weather: context.createGain(), places: context.createGain(), music: context.createGain() }
  for (const part of [parts.ground, parts.bike]) part.connect(effects)
  for (const part of [parts.weather, parts.places]) part.connect(ambient)
  parts.music.connect(music)
  const player = createPlayer(context, parts.music)
  const album = 'createMediaElementSource' in context && typeof Audio !== 'undefined'
    ? createAlbum(context as AudioContext, parts.music, player) : undefined
  const director = createDirector(album ?? player)
  const voices = createVoices(context, buffer, effects), { blip, hiss, pool } = voices, noise = createNoise(context), scatter = createScatter(context)
  // Lush stereo valley reverb for the bicycle bell.
  const bellDry = context.createGain(), bellWet = context.createGain(), bellTone = context.createBiquadFilter(), bellRoom = context.createConvolver()
  const irLength = Math.floor(context.sampleRate * 2.4), ir = context.createBuffer(2, irLength, context.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch)
    for (let i = 0; i < irLength; i++) {
      const t = i / irLength
      data[i] = (Math.random() * 2 - 1) * (1 - t) ** 2.6 * Math.exp(-3.2 * t)
    }
  }
  bellRoom.buffer = ir
  bellTone.type = 'lowpass'
  bellTone.frequency.value = 4400
  bellWet.gain.value = .85
  bellDry.connect(effects)
  bellDry.connect(bellRoom).connect(bellTone).connect(bellWet).connect(effects)
  const bellVoices = createVoices(context, buffer, bellDry, pool)
  const ground = createGround(context, noise, createVoices(context, buffer, parts.ground, pool), parts.ground)
  const bike = createBike(context, buffer, createVoices(context, buffer, parts.bike, pool), parts.bike)
  const places = createPlaces(context, { noise, scatter, hiss: buffer }, parts.places, pool), rain = createRain(context, { noise, scatter }, parts.weather)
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
  breeze.connect(filter).connect(lull).connect(parts.weather)
  wave.start()
  breeze.start()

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
  // The volumes of the menu, and whether the surroundings are asleep because the game is.
  let volumes: Volumes = { effects: usual, ambience: usual, music: usual }, asleep = false, others = 0
  function level(pace: number) {
    effects.gain.setTargetAtTime(loudness(volumes.effects), context.currentTime, .03)
    ambient.gain.setTargetAtTime(asleep ? 0 : loudness(volumes.ambience), context.currentTime, pace)
    // Softer while the game is stopped, and none at all right beside another tune.
    music.gain.setTargetAtTime(scored * loudness(volumes.music) * (asleep ? .5 : 1 - others), context.currentTime, Math.max(pace, .12))
  }
  let quiet = 0, heard = 0
  level(.01)
  let lastFlow = 0
  let under = still, flying = false
  return {
    pool, ground,
    dispose() { album?.dispose() },
    // Leaves nothing but one part.
    solo(only: Part) {
      for (const [name, { gain }] of Object.entries(parts)) gain.value = name === only ? 1 : 0
    },
    volume(next: Volumes) { volumes = { ...next }; level(.03) },
    // A taste of a volume while it is being chosen, even with the surroundings asleep.
    sample(group: keyof Volumes) {
      const now = context.currentTime
      if (group === 'music') { director.taste(); return }
      if (group === 'effects') { this.cue('bell', .7); return }
      if (asleep) {
        ambient.gain.setTargetAtTime(loudness(volumes.ambience), now, .04)
        ambient.gain.setTargetAtTime(0, now + 1.5, .25)
      }
      const { sing, hiss } = createVoices(context, buffer, ambient, pool)
      hiss(520, .22, 1.5, 0, .7)
      for (const [delay, hz] of [[.1, 1500], [.42, 1760], [.7, 1620]] as const) sing([[0, hz], [.12, hz * 1.1], [.24, hz * .97]], .04, .24, { delay, attack: .04, release: .1 })
    },
    mute(value: boolean) {
      master.gain.setTargetAtTime(value ? 0 : .22, context.currentTime, .02)
    },
    // `wet` from 0 to 1 is not another floor: it changes how every one of them sounds.
    update(state: GameState, feedback?: DriveFeedback, wet = 0) {
      const speed = Math.abs(state.pose.speed), now = context.currentTime
      const { effort = 0, braking = false, corner = 0, skid = 0, travelled = 0, grade = 0, bump = 0, landed = 0, flow = 0, towed = false, surface = 'street', load, draft = 0 } = feedback ?? {}
      under = feedback?.floor ?? under
      const aloft = feedback?.air !== undefined
      if (aloft && !flying) hiss(760, .1, .12)
      flying = aloft
      // Joints, stones and clicks go by the metres ridden, so both run on every frame.
      ground.update({ ...under, wet, speed: aloft ? 0 : speed, travelled, corner, skid, braking })
      bike.update({ speed: Math.max(0, state.pose.speed), effort, braking, wet, corner, grade, aloft, towed: !!towed, rough: roughness[surface], yaw: state.pose.yaw, load, draft })
      if (landed) ground.land(landed)
      if (bump && now > quiet || landed) {
        if (!landed) ground.bump(bump)
        if (load) bike.jolt(load, Math.max(bump, landed))
        quiet = now + .14
      }
      if (flow > lastFlow) blip(520 + flow * 130, .12, .18)
      lastFlow = flow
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
    surround(ear: Ear, sources: readonly Sounding[]) {
      places.update(ear, sources)
      let near = 0
      for (const { name, full, far } of players) for (const o of sources) if (o.sound === name) near = Math.max(near, Math.min(1, 1.5 * (1 - Math.max(0, Math.hypot(o.x - ear.x, o.z - ear.z) - full) / (far - full))))
      if (Math.abs(near - others) < .03 && (near > 0 || !others)) return
      others = near
      level(.5)
    },
    // The music, once per frame: it follows the hour, the weather, the place and the pace.
    score(scene: Scene) {
      const now = context.currentTime
      director.update(Math.min(.5, now - heard), scene, others < .3)
      heard = now
    },
    cheer() { director.cheer() },
    // The rain and what it falls on. Without anything the surroundings go to sleep, softly.
    ambience(shower?: Shower) {
      if (asleep === !shower) return shower && rain(shower)
      asleep = !shower
      level(.3)
      if (shower) rain(shower)
    },
    // With a place, it comes from there.
    cue(kind: Cue, strength: number, at?: Point) {
      const { blip, hiss } = at ? places.spot(at, reach) : voices
      if (kind === 'bell') {
        const ring = at ? blip : bellVoices.blip
        for (const [delay, level] of [[0, .28], [.13, .21]] as const) {
          for (const [ratio, share, length] of [[1, 1, 1.55], [2.76, .42, .9], [5.4, .18, .35]] as const)
            ring(1865 * ratio, level * share * strength, length, delay)
        }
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
        for (let i = 0; i < Math.min(3, 1 + strength); i++) blip(1400 + Math.random() * 1400, .014 + .018 * Math.random(), .02, Math.random() * .07)
        hiss(1650 + Math.random() * 550, Math.min(.055, .018 + .009 * strength), .055)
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
      // Answering carillon of the Isla Brisa clock tower.
      else if (kind === 'carillon') {
        for (const [i, pitch] of [784, 988, 1175, 1047, 784].entries()) {
          const delay = .28 + i * .34
          for (const [ratio, share, length] of [[1, .22, 1.3], [2.76, .08, .55]] as const) blip(pitch * ratio, share * strength, length, delay)
        }
      }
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
