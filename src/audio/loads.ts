import type { CargoKind } from '../core/contracts'
import type { Hit } from './floors'

// What stands on the rack, heard when the bicycle jolts and, now and then, on its own. Loads that spill,
// crack or cluck in earnest have a cue apart, see `CargoFeedback`.
export type LoadSound = {
  jolt: readonly (Hit & { after?: number })[] // `after`: seconds behind the knock
  idle: { every: number, hit: Hit } // metres apart, on average, over rough ground
}
export const loadSounds: Readonly<Record<CargoKind, LoadSound>> = {
  // A cardboard box.
  normal: {
    jolt: [{ tones: [[168, 122, .17, .06]], noise: [720, .8, .16, .05] }],
    idle: { every: 17, hit: { tones: [[205, 170, .05, .04]], noise: [820, 1, .05, .03] } },
  },
  // Plates and a cake stand that touch each other.
  delicate: {
    jolt: [{ tones: [[1480, 1470, .03, .1], [2230, 2220, .012, .07]], noise: [640, .8, .08, .04] }, { tones: [[1690, 1680, .018, .09]], after: .05 }],
    idle: { every: 12, hit: { tones: [[1560, 1550, .012, .09]] } },
  },
  // Sacks of flour: weight and hardly any noise.
  heavy: {
    jolt: [{ tones: [[72, 46, .4, .17]], noise: [270, .6, .42, .13] }],
    idle: { every: 15, hit: { tones: [[176, 204, .045, .09], [182, 211, .03, .1]] } },
  },
  // Balloons: rubber against rubber.
  light: {
    jolt: [{ tones: [[290, 370, .08, .08]], noise: [900, .8, .04, .05] }, { tones: [[350, 430, .05, .07]], after: .07 }],
    idle: { every: 11, hit: { tones: [[520, 640, .016, .09], [545, 610, .012, .1]] } },
  },
  // A crate, feathers and an opinion.
  alive: {
    jolt: [{ tones: [[236, 190, .12, .05]], noise: [980, .9, .1, .05] }, { noise: [1150, .8, .09, .05], after: .07 }, { noise: [1050, .8, .07, .05], after: .13 }, { tones: [[690, 860, .05, .06]], after: .1 }],
    idle: { every: 19, hit: { tones: [[590, 680, .022, .07]] } },
  },
  // Water that hits the walls of its tank and comes back.
  liquid: {
    jolt: [{ tones: [[190, 310, .12, .13]], noise: [430, .6, .22, .2] }, { tones: [[260, 390, .06, .1]], noise: [620, .7, .1, .18], after: .17 }],
    idle: { every: 8, hit: { tones: [[300, 420, .035, .07]], noise: [520, .7, .04, .12] } },
  },
  // Planks that slap against each other.
  wide: {
    jolt: [{ tones: [[196, 168, .17, .06], [412, 380, .07, .03]], noise: [880, 1.2, .18, .03], echo: [.06, .55] }],
    idle: { every: 6, hit: { tones: [[230, 205, .055, .04]], noise: [960, 1.3, .05, .02] } },
  },
  // Boxes that knock one after another, all the way up.
  tall: {
    jolt: [150, 176, 204, 238].map((hz, i) => ({ tones: [[hz, hz * .78, .13 - .02 * i, .05]], noise: [640 + 90 * i, .9, .1 - .015 * i, .04], after: i * .045 })),
    idle: { every: 9, hit: { tones: [[214, 180, .05, .04]], noise: [760, 1, .05, .03] } },
  },
}
