import { createLayer } from './noise'
import type { Tools } from './places'

// How hard it rains and what it falls on around the rider, everything from 0 to 1.
export type Shower = { rain: number, trees?: number, wood?: number, water?: number }

// Levels of each part of the rain. Under the trees the wash fades and leaves tap; a deck answers hollow,
// and open water swallows the drops one by one.
export function rainMix({ rain, trees = 0, wood = 0, water = 0 }: Shower) {
  return {
    wash: rain * (1 - .55 * trees) * (1 - .25 * wood), hz: 1050 - 420 * trees - 160 * water,
    leaves: rain * trees, wood: rain * wood, water: rain * water * (1 - .6 * wood),
  }
}

export function createRain(context: BaseAudioContext, { noise, scatter }: Pick<Tools, 'noise' | 'scatter'>, out: AudioNode) {
  const wash = createLayer(context, noise(.2), { shape: 'bandpass', hz: 1050, q: .6 }, out)
  const leaves = createLayer(context, noise(.92), { shape: 'bandpass', hz: 1250, q: .8 }, out)
  const wood = createLayer(context, scatter({ rate: 22, low: 210, high: 470, fade: .016 }), { shape: 'lowpass', hz: 1500 }, out)
  const water = createLayer(context, scatter({ rate: 30, low: 620, high: 1500, fade: .012, rise: 1.5 }), { shape: 'lowpass', hz: 2400 }, out)
  let before = ''
  return (shower: Shower) => {
    const mix = rainMix(shower), state = Object.values(mix).map(v => v.toFixed(2)).join(), now = context.currentTime
    if (state === before) return
    before = state
    wash.level.gain.setTargetAtTime(.13 * mix.wash, now, .6)
    wash.filter.frequency.setTargetAtTime(mix.hz, now, .5)
    leaves.level.gain.setTargetAtTime(.09 * mix.leaves, now, .4)
    wood.level.gain.setTargetAtTime(.3 * mix.wood, now, .3)
    water.level.gain.setTargetAtTime(.12 * mix.water, now, .5)
  }
}
