import type { Crop, Floor, Footing } from '../core/contracts'

// How every floor sounds under a tyre. The synthesizer knows none of them by name: a new one is a
// new row here. Frequencies in Hz, times in seconds, distances in metres.

// Filtered noise. `grain` goes from an even hiss (0) to separate crackles (1).
export type Band = { grain: number, shape: 'lowpass' | 'bandpass' | 'highpass', hz: number, rise?: number, q?: number, gain: number }
// One short knock: tones that fall from one pitch to another, a puff of noise and perhaps an echo.
export type Hit = {
  tones?: readonly (readonly [from: number, to: number, gain: number, length: number])[]
  noise?: readonly [hz: number, q: number, gain: number, length: number]
  echo?: readonly [delay: number, share: number]
}
export type FloorSound = {
  roll: readonly Band[] // `rise` adds Hz for every m/s
  level: number // how loud it is as a whole: the first thing to touch when one floor stands out
  pace: number // m/s at which rolling reaches two thirds of its loudness
  seams?: { every: number, hit: Hit } // joints and boards, always as far apart
  loose?: readonly { every: number, hit: Hit, leafy?: boolean }[] // now and then, on average as far apart
  corner?: number // how much louder in a hard turn
  deep?: boolean // louder the deeper the water
  skid: Band // the locked rear wheel
  brake: Band // tyres holding back without sliding
  // Rain: how much water hisses, and how much of the dust and dry leaves it silences.
  wet: { hiss: number, hush: number }
}

const pebble: Hit = { tones: [[1500, 1150, .05, .024]], noise: [1900, 1.5, .08, .026] }
const field = { pace: 4.2, wet: { hiss: .03, hush: .35 }, skid: { grain: .6, shape: 'bandpass', hz: 700, q: .8, gain: .45 }, brake: { grain: .4, shape: 'bandpass', hz: 620, q: .7, gain: .12 } } as const

export const floorSounds: Readonly<Record<Exclude<Floor, 'crop'> | `crop:${Crop}`, FloorSound>> = {
  // An even, low hum, almost silent.
  asphalt: {
    roll: [{ grain: 0, shape: 'lowpass', hz: 130, rise: 12, q: .8, gain: .34 }, { grain: 0, shape: 'bandpass', hz: 900, rise: 60, q: .7, gain: .028 }],
    level: 7, pace: 7, wet: { hiss: .17, hush: 0 },
    skid: { grain: .1, shape: 'bandpass', hz: 1900, q: 1.8, gain: .46 }, brake: { grain: 0, shape: 'bandpass', hz: 1300, q: 1.2, gain: .06 },
  },
  // Regular little knocks of its joints.
  paving: {
    roll: [{ grain: .15, shape: 'lowpass', hz: 240, rise: 14, q: .7, gain: .26 }, { grain: .3, shape: 'bandpass', hz: 1100, rise: 50, q: .7, gain: .035 }],
    level: 5.5, pace: 6, seams: { every: 1.2, hit: { tones: [[172, 118, .17, .05]], noise: [1250, 1.2, .15, .022] } }, wet: { hiss: .15, hush: 0 },
    skid: { grain: .2, shape: 'bandpass', hz: 1500, q: 1.4, gain: .5 }, brake: { grain: .1, shape: 'bandpass', hz: 1100, q: 1, gain: .08 },
  },
  // Fine crunch with a pebble now and then.
  trail: {
    roll: [{ grain: .55, shape: 'lowpass', hz: 640, rise: 22, q: .5, gain: .3 }, { grain: .8, shape: 'bandpass', hz: 1700, rise: 25, q: .9, gain: .075 }],
    level: 2.2, pace: 5, loose: [{ every: 2.6, hit: pebble }], corner: .3, wet: { hiss: .035, hush: .45 },
    skid: { grain: .6, shape: 'bandpass', hz: 820, q: .7, gain: .5 }, brake: { grain: .5, shape: 'bandpass', hz: 900, q: .7, gain: .1 },
  },
  // Coarse and loose: it gives way in every turn.
  gravel: {
    roll: [{ grain: .85, shape: 'bandpass', hz: 800, rise: 22, q: .6, gain: .6 }, { grain: .9, shape: 'bandpass', hz: 1900, rise: 20, q: 1, gain: .11 }, { grain: .4, shape: 'lowpass', hz: 280, gain: .16 }],
    level: 0.94, pace: 4.2, loose: [{ every: 1.1, hit: pebble }, { every: 1.9, hit: { tones: [[980, 700, .09, .035]], noise: [1350, 1.2, .16, .04] } }], corner: .7, wet: { hiss: .035, hush: .22 },
    skid: { grain: .85, shape: 'bandpass', hz: 760, q: .6, gain: .62 }, brake: { grain: .8, shape: 'bandpass', hz: 950, q: .7, gain: .16 },
  },
  // A soft, muffled brush.
  grass: {
    roll: [{ grain: .35, shape: 'bandpass', hz: 430, rise: 22, q: .5, gain: .3 }, { grain: .5, shape: 'bandpass', hz: 1700, rise: 40, q: .6, gain: .035 }],
    level: 1.7, pace: 5.5, corner: .3, wet: { hiss: .03, hush: .1 },
    skid: { grain: .5, shape: 'bandpass', hz: 560, q: .7, gain: .42 }, brake: { grain: .3, shape: 'bandpass', hz: 520, q: .7, gain: .12 },
  },
  // Dry leaves, and twigs that snap every so often.
  forest: {
    roll: [{ grain: .82, shape: 'bandpass', hz: 1750, rise: 22, q: .8, gain: .3 }, { grain: .35, shape: 'lowpass', hz: 420, rise: 12, gain: .2 }],
    level: 1.1, pace: 4.8, corner: .4, wet: { hiss: .03, hush: .55 },
    loose: [
      { every: 1.1, leafy: true, hit: { noise: [2100, .9, .13, .08] } },
      { every: 8.5, leafy: true, hit: { tones: [[1050, 420, .16, .03], [1700, 1150, .06, .014]], noise: [1900, 1.3, .24, .03], echo: [.022, .5] } },
    ],
    skid: { grain: .75, shape: 'bandpass', hz: 1050, q: .6, gain: .5 }, brake: { grain: .7, shape: 'bandpass', hz: 1500, q: .7, gain: .1 },
  },
  // A dull hiss with hardly any treble.
  sand: {
    roll: [{ grain: .12, shape: 'lowpass', hz: 620, rise: 25, q: .4, gain: .33 }],
    level: 1.9, pace: 4, corner: .5, wet: { hiss: .04, hush: .3 },
    skid: { grain: .25, shape: 'lowpass', hz: 760, q: .5, gain: .5 }, brake: { grain: .1, shape: 'lowpass', hz: 560, q: .5, gain: .22 },
  },
  // Dry stalks that lash the spokes.
  'crop:wheat': {
    ...field, level: 1.2, roll: [{ grain: .6, shape: 'bandpass', hz: 1500, rise: 25, q: .8, gain: .26 }, { grain: .3, shape: 'lowpass', hz: 360, gain: .13 }],
    loose: [{ every: .42, leafy: true, hit: { noise: [1900, 1.1, .13, .035] } }],
  },
  // Big leaves that slap and stems as thick as a finger.
  'crop:sunflower': {
    ...field, level: 1.2, roll: [{ grain: .5, shape: 'bandpass', hz: 950, rise: 30, q: .6, gain: .26 }, { grain: .3, shape: 'lowpass', hz: 300, gain: .15 }],
    loose: [{ every: .9, hit: { tones: [[250, 150, .15, .05]], noise: [1150, .9, .26, .06] } }, { every: 2.4, leafy: true, hit: { noise: [1700, .8, .13, .08] } }],
  },
  // Low bushes: soft and thick, with thin twigs.
  'crop:lavender': {
    ...field, level: 1.3, roll: [{ grain: .45, shape: 'bandpass', hz: 1300, rise: 25, q: .7, gain: .22 }, { grain: .2, shape: 'lowpass', hz: 420, gain: .15 }],
    loose: [{ every: .62, hit: { noise: [1500, 1.4, .12, .055] } }],
  },
  // Earth between the rows, vine leaves and hard shoots.
  'crop:vine': {
    ...field, level: 1.3, roll: [{ grain: .7, shape: 'bandpass', hz: 1050, rise: 22, q: .7, gain: .26 }, { grain: .35, shape: 'lowpass', hz: 280, gain: .2 }],
    loose: [{ every: 1.3, hit: { tones: [[640, 380, .13, .035]], noise: [1700, 1.8, .16, .03] } }, { every: 1.8, leafy: true, hit: { noise: [1900, .9, .11, .07] } }],
  },
  // A hollow tap for every board of the pier.
  wood: {
    roll: [{ grain: .15, shape: 'lowpass', hz: 210, rise: 8, q: 1.6, gain: .22 }, { grain: .3, shape: 'bandpass', hz: 620, rise: 20, q: 1.2, gain: .05 }],
    level: 3.3, pace: 6, seams: { every: .5, hit: { tones: [[218, 176, .16, .075], [437, 396, .11, .045], [905, 850, .04, .02]], noise: [1050, 2.2, .18, .02] } }, wet: { hiss: .1, hush: .1 },
    skid: { grain: .2, shape: 'bandpass', hz: 720, q: 1.6, gain: .7 }, brake: { grain: .1, shape: 'bandpass', hz: 640, q: 1.4, gain: .12 },
  },
  // The deck hangs from its cables: deep, ringing, with steel joints.
  bridge: {
    roll: [{ grain: 0, shape: 'lowpass', hz: 84, rise: 4, q: 5, gain: .3 }, { grain: 0, shape: 'bandpass', hz: 205, rise: 5, q: 7, gain: .22 }, { grain: 0, shape: 'bandpass', hz: 700, rise: 30, q: .8, gain: .05 }],
    level: 3.5, pace: 6, seams: { every: 7.5, hit: { tones: [[96, 74, .22, .22], [613, 609, .085, .42], [1427, 1421, .034, .3]], noise: [520, 1.2, .24, .04], echo: [.05, .55] } }, wet: { hiss: .15, hush: 0 },
    skid: { grain: .1, shape: 'bandpass', hz: 1500, q: 2, gain: .5 }, brake: { grain: 0, shape: 'bandpass', hz: 900, q: 1.4, gain: .08 },
  },
  // Dry blocks with a short answer from the arch below.
  stone: {
    roll: [{ grain: .3, shape: 'bandpass', hz: 620, rise: 25, q: .8, gain: .17 }],
    level: 3.1, pace: 5.5, seams: { every: .8, hit: { tones: [[330, 250, .1, .022]], noise: [2050, 1.6, .19, .015], echo: [.075, .42] } }, wet: { hiss: .15, hush: 0 },
    skid: { grain: .3, shape: 'bandpass', hz: 1700, q: 1.3, gain: .55 }, brake: { grain: .15, shape: 'bandpass', hz: 1200, q: 1, gain: .09 },
  },
  // Splashes, more of them the deeper it gets.
  water: {
    roll: [{ grain: .3, shape: 'lowpass', hz: 480, rise: 20, q: .5, gain: .5 }, { grain: .5, shape: 'bandpass', hz: 1250, rise: 25, q: .7, gain: .11 }],
    level: 1.7, pace: 3.5, deep: true, corner: .4, wet: { hiss: 0, hush: 0 },
    loose: [{ every: .34, hit: { tones: [[520, 900, .06, .05]] } }, { every: .8, hit: { noise: [900, .8, .2, .11] } }],
    skid: { grain: .5, shape: 'bandpass', hz: 900, q: .6, gain: .45 }, brake: { grain: .5, shape: 'bandpass', hz: 700, q: .7, gain: .25 },
  },
}
export type FloorKey = keyof typeof floorSounds
export const floorKeys = Object.keys(floorSounds) as FloorKey[]
export const keyOf = ({ floor, crop = 'wheat' }: Footing): FloorKey => floor === 'crop' ? `crop:${crop}` : floor

const share = (speed: number, pace: number) => 1 - Math.exp(-speed / pace)
// What a wheel plays at a speed: `wet` and `corner` from 0 to 1. Levels are linear gains.
export function rolling(sound: FloorSound, speed: number, { wet = 0, corner = 0, depth = .2 } = {}) {
  const loud = sound.level * share(speed, sound.pace) * (1 + (sound.corner ?? 0) * corner) * (sound.deep ? Math.min(1.25, .3 + 2.4 * depth) : 1), kept = 1 - sound.wet.hush * wet
  return {
    bands: sound.roll.map(o => ({
      hz: o.hz + (o.rise ?? 0) * speed,
      // Dust and leaves live in the crackle: the hum below stays as it was.
      gain: o.gain * loud * (o.grain > .4 ? kept : 1),
    })),
    // Water thrown up by the tread, brighter the faster it spins.
    hiss: { hz: 1500 + 70 * speed, gain: sound.wet.hiss * wet * share(speed, 5) },
    leaves: kept,
    knock: loud ? sound.level * (.45 + .55 * Math.min(1, speed / 5)) : 0,
  }
}
