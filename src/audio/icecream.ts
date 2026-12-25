import type { Tune } from './tune'
import type { Voices } from './voices'

// A comb of small steel teeth: a round note that dies away by itself, with a hint of metal on top.
function tooth({ blip }: Voices, hertz: number, _: number, level: number, delay: number) {
  blip(hertz, .2 * level, 1.15, delay)
  blip(hertz * 2.76, .026 * level, .3, delay)
}
// The low ones, softer, keep the turning of the crank.
function low({ blip }: Voices, hertz: number, _: number, level: number, delay: number) { blip(hertz, .09 * level, .8, delay) }

// A little waltz of our own, sixteen bars and four of rest: [beat, semitones from A, beats, loudness].
export const icecream: Tune = {
  tempo: 126, beats: 60,
  parts: [
    { play: tooth, notes: [
      [0, 10, 1.5], [1.5, 12, .5, .8], [2, 15, 1], [3, 19, 2], [5, 17, 1, .8], [6, 15, 1], [7, 12, 1, .8], [8, 8, 1, .8], [9, 17, 3],
      [12, 10, 1.5], [13.5, 12, .5, .8], [14, 15, 1], [15, 22, 1], [16, 19, 1, .8], [17, 14, 1, .8], [18, 12, 1], [19, 15, .5, .8], [19.5, 17, .5, .8], [20, 14, 1], [21, 15, 3],
      [24, 20, 1.5], [25.5, 19, .5, .8], [26, 15, 1], [27, 19, 1.5], [28.5, 17, .5, .8], [29, 10, 1], [30, 17, 1], [31, 20, .5, .8], [31.5, 19, .5, .8], [32, 17, 1], [33, 14, 2], [35, 10, 1, .8],
      [36, 10, .5, .8], [36.5, 15, .5, .8], [37, 19, .5], [37.5, 22, .5], [38, 19, 1, .8], [39, 12, .5, .8], [39.5, 15, .5, .8], [40, 19, 1], [41, 15, 1, .8], [42, 20, 1], [43, 17, 1], [44, 14, 1], [45, 15, 2], [47, 27, 1, .5],
    ] },
    // One low note and two higher ones in every bar.
    { play: low, notes: ([[-9, -2, 3], [-12, -5, 3], [-4, 0, 3], [-2, 2, 5], [-9, -2, 3], [-5, -2, 2], [-4, 0, 5], [-9, -2, 3], [-4, 0, 3], [-9, -2, 3], [-7, 0, 5], [-2, 2, 5], [-9, -2, 3], [-12, -5, 3], [-7, 0, 5], [-9, -2, 3]] as const)
      .flatMap(([root, third, fifth], bar) => [[bar * 3, root, 1], [bar * 3 + 1, third, 1, .7], [bar * 3 + 2, fifth, 1, .7]] as const) },
  ],
}
