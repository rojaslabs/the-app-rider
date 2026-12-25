import type { Performer } from './places'
import { perform, type Tune } from './tune'
import type { Voices } from './voices'

// The barrel organ of the carousel, playing a waltz of our own. Half of every round is silence.
const pipe = ({ sing }: Voices, hz: number, seconds: number, level: number, delay: number) => {
  sing([[0, hz], [.1, hz]], .06 * level, seconds * .9, { delay, attack: .035, release: .09, shape: 'triangle', tremble: [5.4, .004] })
}
const reed = ({ sing }: Voices, hz: number, seconds: number, level: number, delay: number) => {
  sing([[0, hz], [.1, hz]], .045 * level, seconds * .7, { delay, attack: .02, release: .08 })
}
const melody = [
  [0, 0, 1], [1, 3, 1], [2, 0, 1], [3, -4, 1], [4, 0, 1], [5, 5, 1], [6, 3, 2], [8, 1, 1], [9, -2, 2],
  [12, 1, 1], [13, 5, 1], [14, 1, 1], [15, -2, 1], [16, 1, 1], [17, 7, 1], [18, 5, 2], [20, 3, 1], [21, 0, 2],
  [24, 8, 1], [25, 7, .5], [25.5, 5, .5], [26, 3, 1], [27, 5, 1], [28, 3, 1], [29, 0, 1], [30, 1, 1.5], [31.5, 0, .5], [32, -2, 1], [33, 5, 2], [35, 7, 1],
  [36, 8, 1], [37, 3, 1], [38, 0, 1], [39, 1, 1], [40, -2, 1], [41, -5, 1], [42, -4, 1], [43, -2, 1], [44, 0, 1], [45, -4, 2.4],
] as const
// Bass on the first beat and a chord on the other two: F, C7, G minor and B flat.
const chords = { F: [-28, -12, -9], C: [-21, -11, -5], G: [-26, -11, -7], B: [-23, -11, -7] } as const
const bars = ['F', 'F', 'C', 'C', 'C', 'C', 'F', 'F', 'F', 'F', 'G', 'B', 'F', 'C', 'C', 'F'] as const
export const waltz: Tune = {
  tempo: 126, beats: 96,
  parts: [
    { play: pipe, notes: melody },
    { play: reed, notes: bars.flatMap((name, bar) => { const [bass, low, high] = chords[name]; return [[bar * 3, bass, 1, 1], ...[1, 2].flatMap(beat => [[bar * 3 + beat, low, .6, .5], [bar * 3 + beat, high, .6, .5]] as const)] as const }) },
  ],
}
export const carousel: Performer = {
  full: 9, far: 150,
  begin(voices) { return { play: perform(waltz, voices) } },
}
