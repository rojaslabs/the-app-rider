import type { Footing } from '../core/contracts'
import { floorSounds, keyOf, rolling, type Band, type FloorKey, type Hit } from './floors'
import { createLayer } from './noise'
import type { Voices } from './voices'

export type Ride = {
  front: Footing, rear: Footing
  speed: number // m/s, never negative
  travelled: number // metres so far
  corner?: number, skid?: number, wet?: number // 0..1
  braking?: boolean
}
// Seconds from one floor to the next one.
export const crossing = .1
// Metres from the front wheel to the rear one, and how much of a joint each of them plays: together,
// as loud as a single knock.
export const wheelbase = 1.18
const share = { front: .88, rear: .5 }

// How many metres are left until the next joint, and until the next chance knock of each kind. With
// `behind`, every joint is met again by the wheel that comes so many metres later.
export function createSteps(play: (hit: Hit, share: number, leafy: boolean, wheel?: 'front' | 'rear') => void, random = Math.random, behind = 0) {
  let on: FloorKey | undefined, last: number | undefined, seam = 0, chances: number[] = []
  // Joints between both wheels, from the oldest: where the rear one gets to them.
  const between: { at: number, hit: Hit }[] = []
  const draw = (every: number) => every * (.35 + 1.3 * random())
  // `share` tells how far into the metres just ridden each one falls, 0..1.
  return (key: FloorKey, travelled: number) => {
    const { seams, loose = [] } = floorSounds[key]
    if (key !== on) {
      on = key
      seam = seams ? seams.every / 2 : 0
      chances = loose.map(o => draw(o.every))
    }
    const ridden = travelled - (last ?? travelled)
    last = travelled
    // After a jump to somewhere else there is nothing to catch up with.
    if (ridden > 5) between.length = 0
    if (ridden <= 0 || ridden > 5) return
    if (seams) for (seam -= ridden; seam <= 0; seam += seams.every) {
      play(seams.hit, 1 + seam / ridden, false, 'front')
      if (behind) between.push({ at: travelled + seam + behind, hit: seams.hit })
    }
    while (between[0] && between[0].at <= travelled) { const { at, hit } = between.shift()!; play(hit, 1 - (travelled - at) / ridden, false, 'rear') }
    loose.forEach((o, i) => {
      for (chances[i]! -= ridden; chances[i]! <= 0; chances[i]! += draw(o.every)) play(o.hit, 1 + chances[i]! / ridden, !!o.leafy)
    })
  }
}

// Tyres on whatever lies below. Each wheel asks for its own floor, so the front one is heard first.
export function createGround(context: BaseAudioContext, noise: (grain: number) => AudioBuffer, voices: Voices, out: AudioNode) {
  const fades = [0, 1].map(rising => Float32Array.from({ length: 33 }, (_, i) => Math[rising ? 'sin' : 'cos'](i / 32 * Math.PI / 2)))
  const layer = (band: Pick<Band, 'grain' | 'shape' | 'q' | 'hz'>, into: AudioNode) => createLayer(context, noise(band.grain), band, into)
  // Everything one wheel can play on one floor.
  function strip(key: FloorKey) {
    const { roll, skid, brake } = floorSounds[key], fade = context.createGain(), now = context.currentTime
    fade.gain.value = 0
    fade.gain.setValueCurveAtTime(fades[1]!, now, crossing)
    fade.connect(out)
    const bands = roll.map(band => layer(band, fade)), locked = layer(skid, fade), held = layer(brake, fade)
    return {
      key, bands, locked, held, fresh: true,
      leave() {
        const now = context.currentTime
        fade.gain.cancelScheduledValues(now)
        fade.gain.setValueCurveAtTime(fades[0]!, now, crossing)
        for (const { source } of [...bands, locked, held]) source.stop(now + crossing + .02)
        bands[0]!.source.onended = () => fade.disconnect()
      },
    }
  }
  const wheels = [{ strip: undefined as ReturnType<typeof strip> | undefined, since: -1 }, { strip: undefined as ReturnType<typeof strip> | undefined, since: -1 }]
  const spray = layer({ grain: 0, shape: 'bandpass', hz: 3000, q: .5 }, out)
  let knock = 0, leaves = 1, pace = 0
  const step = createSteps((hit, along, leafy, wheel) => {
    const gain = knock * (leafy ? leaves : 1) * (wheel ? share[wheel] : 1)
    // Evenly along the metres of this frame, however long it was. More weight rests on the rear wheel.
    if (gain > .02) voices.strike(hit, { gain, pitch: wheel === 'rear' ? .93 : 1, delay: Math.min(.05, Math.max(0, along) * pace) })
  }, Math.random, wheelbase)
  let before = '', previous = 0
  return {
    // Tells which floors are being heard.
    get playing() { return wheels.map(o => o.strip?.key) },
    // Both wheels coming down, `force` 0..1: a dull thud and a handful of what lies there.
    land(force: number) {
      const key = wheels[0]!.strip?.key
      if (!key) return
      const { skid, seams, loose = [], level } = floorSounds[key], gain = Math.min(1.6, level) * force
      voices.blip(84, .42 * force, .15, 0, 52)
      voices.hiss(skid.hz * .8, .8 * skid.gain * force, .17, .005, .7)
      if (seams) voices.strike(seams.hit, { gain: .7 * level * force })
      for (const { hit, leafy } of loose) for (const delay of [.01, .05]) voices.strike(hit, { gain: 1.5 * gain * (leafy ? leaves : 1), delay })
    },
    // One wheel meets a lump: shorter and drier, but still made of the same things.
    bump(force: number) {
      const key = wheels[0]!.strip?.key
      if (!key) return
      const { skid, seams, loose = [], level } = floorSounds[key], gain = Math.min(1.6, level) * force
      voices.blip(98, .1 + .4 * force, .11, 0, 66)
      voices.hiss(skid.hz * .9, .4 * skid.gain * force, .07, 0, .8)
      if (seams) voices.strike(seams.hit, { gain: .5 * level * force })
      if (loose[0]) voices.strike(loose[0].hit, { gain: 1.2 * gain * (loose[0].leafy ? leaves : 1), delay: .01 })
    },
    update({ front, rear, speed, travelled, corner = 0, skid = 0, wet = 0, braking = false }: Ride) {
      const now = context.currentTime, keys = [keyOf(front), keyOf(rear)] as const
      wheels.forEach((wheel, i) => {
        // One change at a time: along an edge the wheels go in and out all the time.
        if (wheel.strip?.key === keys[i] || now - wheel.since < crossing + .005) return
        wheel.strip?.leave()
        wheel.strip = strip(keys[i]!)
        wheel.since = now
        before = ''
      })
      const own = [front, rear].map((o, i) => rolling(floorSounds[wheels[i]!.strip!.key], speed, { wet, corner, depth: o.depth ?? .2 }))
      pace = speed > .2 ? Math.max(0, travelled - previous) / speed : 0
      previous = travelled
      knock = own[0]!.knock
      leaves = own[0]!.leaves
      step(wheels[0]!.strip!.key, travelled)
      const state = [speed.toFixed(1), corner.toFixed(1), skid.toFixed(2), wet.toFixed(2), braking, front.depth?.toFixed(2), rear.depth?.toFixed(2)].join()
      if (state === before) return
      before = state
      const spin = .6 + .1 * speed
      wheels.forEach(({ strip }, i) => {
        const { locked, held, bands, key } = strip!, sound = floorSounds[key]
        // A new one is already at its level: only the crossing between both is heard.
        const lead = strip!.fresh ? .001 : .05
        strip!.fresh = false
        bands.forEach(({ source, filter, level }, k) => {
          const { hz, gain } = own[i]!.bands[k]!
          source.playbackRate.setTargetAtTime(spin, now, lead)
          filter.frequency.setTargetAtTime(hz, now, lead)
          level.gain.setTargetAtTime(gain * .7, now, lead)
        })
        // Only the rear wheel locks.
        locked.level.gain.setTargetAtTime(i ? sound.skid.gain * skid : 0, now, .02)
        held.level.gain.setTargetAtTime(braking && !skid ? sound.brake.gain * Math.min(1, speed / 4) * .7 : 0, now, .04)
      })
      const water = own.reduce((sum, o) => sum + o.hiss.gain, 0) / 2
      spray.filter.frequency.setTargetAtTime(own[0]!.hiss.hz, now, .1)
      spray.level.gain.setTargetAtTime(water, now, .08)
    },
  }
}
