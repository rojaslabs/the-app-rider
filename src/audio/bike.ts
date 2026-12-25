import type { CargoKind } from '../core/contracts'
import { loadSounds } from './loads'
import { bikeMix, type Riding } from './mix'
import { createLayer } from './noise'
import type { Voices } from './voices'

const click = 1 / 3.5 // metres between two clicks of the freewheel

// Clicks of the freewheel, by the metres rolled without pedalling. Every other one is stronger.
export function createClicks(play: (share: number, strong: boolean) => void) {
  let left = click, strong = false
  // `share` tells how far into the metres just rolled each one falls, 0..1.
  return (metres: number) => { for (left -= metres; left <= 0; left += click) play(1 + left / metres, strong = !strong) }
}

// The frame complains at the hardest point of a stroke, and only on a real climb.
export function createStrain(play: (force: number) => void, random = Math.random) {
  let before = 0, rising = false
  return (effort: number, grade: number) => {
    const force = Math.min(1, (grade - .045) / .065), hardest = rising && effort < before
    rising = effort > before || (rising && effort === before)
    before = effort
    if (hardest && force > 0 && effort > .5 && random() < .75) play(force)
  }
}

// Wet rims sing for a moment when they are grabbed at speed, once each time the brakes go on.
export function createSqueal() {
  let held = false, rest = 0
  return (dt: number, braking: boolean, speed: number, wet: number) => {
    const fresh = braking && !held
    held = braking
    rest = Math.max(0, rest - dt)
    if (!fresh || rest || wet < .4 || speed < 4.5) return 0
    rest = 2.5
    return (.4 + .6 * wet) * Math.min(1, speed / 8)
  }
}

// Links of a chain going over the teeth: small metal ticks, 48 per second, none like the one before.
function links(context: BaseAudioContext) {
  const { sampleRate: rate } = context, buffer = context.createBuffer(1, rate * 2, rate), samples = buffer.getChannelData(0), every = rate / 48
  for (let k = 0; k < 96; k++) {
    const from = Math.floor((k + .18 * Math.random()) * every), loud = (.4 + .6 * Math.random()) * (k % 2 ? .55 : 1), hz = 1050 + 500 * Math.random(), fade = rate * (.0016 + .0014 * Math.random())
    for (let i = 0; i < fade * 6; i++) samples[(from + i) % samples.length]! += loud * Math.exp(-i / fade) * (.55 * Math.sin(i / rate * hz * 6.283) + .45 * (Math.random() * 2 - 1))
  }
  return buffer
}

// The bicycle itself: chain, freewheel, brakes, frame, load and the air around it. The ground is apart.
export function createBike(context: BaseAudioContext, buffer: AudioBuffer, voices: Voices, out: AudioNode) {
  const chain = createLayer(context, links(context), { shape: 'bandpass', hz: 1300, q: .6 }, out)
  const pads = createLayer(context, buffer, { shape: 'bandpass', hz: 700, q: 1.1 }, out)
  const pan = context.createStereoPanner()
  pan.connect(out)
  const wind = createLayer(context, buffer, { shape: 'bandpass', hz: 480, q: .9 }, pan)
  // It never blows evenly.
  const gust = context.createOscillator(), swing = context.createGain()
  gust.frequency.value = .37
  swing.gain.value = 70
  gust.connect(swing).connect(wind.filter.frequency)
  gust.start()
  let metres = 0, pace = 0, loud = 0
  const clicks = createClicks((share, strong) => {
    voices.blip(strong ? 1850 : 1690, loud * (strong ? 1 : .6) * (.85 + .3 * Math.random()), .016, Math.max(0, share) * pace)
  })
  const strain = createStrain(force => {
    // Leather and old tubes: a few dull pulses that climb a little.
    const from = 205 + 40 * Math.random(), n = 4 + Math.round(2 * Math.random())
    for (let i = 0; i < n; i++) voices.strike({ tones: [[from + 14 * i, from + 9 * i, .08, .034]], noise: [760, 1.6, .05, .028] }, { gain: (.5 + .5 * force) * (1 - .5 * i / n), delay: i * (.03 + .008 * Math.random()) })
  })
  const squeal = createSqueal()
  let last = context.currentTime, heading = 0, side = 0, before = '', ahead = 0
  return {
    // The load answers to every jolt, `force` 0..1.
    jolt(kind: CargoKind, force: number) {
      for (const { after = 0, ...hit } of loadSounds[kind].jolt) voices.strike(hit, { gain: .7 + 2.3 * force, delay: after })
    },
    update(riding: Riding & { yaw: number, load?: CargoKind | undefined }) {
      const now = context.currentTime, dt = Math.min(.1, now - last), { speed, wet = 0, braking = false, effort = 0, grade = 0, corner = 0, load, aloft = false, rough = 0 } = riding
      last = now
      const turned = Math.sin(riding.yaw - heading)
      heading = riding.yaw
      // Which way it is turning, without jumping from one ear to the other.
      side += ((Math.abs(turned) > 1e-5 ? Math.sign(turned) : 0) * corner - side) * (1 - Math.exp(-6 * dt))
      const mix = bikeMix(riding)
      metres = speed * dt
      pace = dt
      loud = mix.click
      if (loud) clicks(metres)
      strain(effort, grade)
      const cry = squeal(dt, braking, speed, wet)
      if (cry) for (const [ratio, share] of [[1, 1], [1.5, .3]] as const)
        voices.sing([[0, 1120 * ratio], [.1, 1210 * ratio], [.34, 1060 * ratio]], .05 * cry * share, .34, { attack: .05, release: .16, tremble: [27, .012] })
      // Now and then something on the rack settles, sooner on rough ground.
      const idle = load && !aloft ? loadSounds[load].idle : undefined
      if (idle && metres && (ahead -= metres * (.3 + .7 * rough)) < 0) {
        if (speed > .8) voices.strike(idle.hit, { gain: .6 + .9 * rough })
        ahead = idle.every * (.4 + 1.2 * Math.random())
      }
      const state = [speed.toFixed(1), mix.wheel.toFixed(3), mix.rub.toFixed(3), side.toFixed(1), corner.toFixed(1), (riding.draft ?? 0).toFixed(1), !!riding.towed].join()
      if (state === before) return
      before = state
      chain.source.playbackRate.setTargetAtTime(mix.rate, now, .08)
      chain.level.gain.setTargetAtTime(mix.wheel, now, .04)
      pads.filter.frequency.setTargetAtTime(mix.pads, now, .06)
      pads.level.gain.setTargetAtTime(mix.rub, now, .03)
      wind.level.gain.setTargetAtTime(mix.wind, now, .15)
      wind.filter.frequency.setTargetAtTime(mix.air, now, .2)
      // The outer ear gets the most of it.
      pan.pan.setTargetAtTime(-.55 * side, now, .15)
    },
  }
}
