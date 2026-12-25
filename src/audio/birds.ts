import type { Performer } from './places'
import type { Voices } from './voices'

const luck = (low: number, high: number) => low + (high - low) * Math.random()
type Call = (voices: Voices, pitch: number) => void
// A bird says something, stays quiet for a while and never repeats itself exactly.
const bird = (call: Call, [low, high]: readonly [number, number], far = 62): Performer => ({
  full: 7, far,
  begin(voices) {
    let next = 0
    const own = luck(.94, 1.06)
    return { play(now) {
      next ||= now + luck(.3, high * .6)
      if (now < next) return
      call(voices, own * luck(.98, 1.02))
      next = now + luck(low, high)
    } }
  },
})

// Two clear whistles and a soft trill.
export const sparrow = bird(({ sing }, p) => {
  sing([[0, 2150 * p], [.16, 2100 * p]], .035, .17)
  sing([[0, 1780 * p], [.18, 1740 * p]], .035, .19, { delay: .22 })
  for (let i = 0; i < 6; i++) sing([[0, 2060 * p], [.05, 1800 * p]], .024 * (1 - i * .1), .055, { delay: .47 + i * .07, attack: .01, release: .03 })
}, [5, 13])
// Round, unhurried phrases.
export const thrush = bird(({ sing }, p) => {
  let at = 0
  for (let i = 3 + Math.floor(3 * Math.random()); i > 0; i--) {
    const from = [1320, 1480, 1660, 1980, 1760][Math.floor(5 * Math.random())]! * p, long = luck(.12, .26)
    sing([[0, from], [long * .5, from * luck(1.04, 1.16)], [long, from * luck(.9, 1.02)]], luck(.022, .036), long, { delay: at, attack: .03 })
    at += long + luck(.05, .16)
  }
}, [6, 15])
// One long whistle that falls.
export const whistler = bird(({ sing }, p) => {
  for (const delay of Math.random() < .5 ? [0] : [0, .95]) sing([[0, 1880 * p], [.14, 2020 * p], [.52, 1430 * p]], .034, .54, { delay, attack: .08, release: .2 })
}, [7, 17])
// Low and drowsy.
export const dove = bird(({ sing }, p) => {
  for (const [delay, hz, long] of [[0, 470, .2], [.3, 520, .42], [.85, 460, .3]] as const) sing([[0, hz * p], [long * .4, hz * 1.05 * p], [long, hz * .96 * p]], .085, long, { delay, attack: .06, release: .14 })
}, [9, 20], 80)
// A gull, softened by the distance.
export const gull = bird(({ sing }, p) => {
  for (let i = 0; i < 2 + Math.round(Math.random()); i++) sing([[0, 860 * p], [.08, 1160 * p], [.34, 800 * p]], .04 * (1 - i * .22), .36, { delay: i * .46, attack: .05, release: .16, shape: 'triangle' })
}, [8, 19], 150)
