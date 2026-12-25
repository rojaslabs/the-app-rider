import type { Performer } from './places'

const luck = (low: number, high: number) => low + (high - low) * Math.random()

// A cricket in the grass, four short strokes at a time.
export const cricket: Performer = {
  full: 4, far: 34,
  begin({ sing }) {
    const pitch = luck(3300, 3800)
    let next = 0
    return { play(now) {
      next ||= now + luck(0, 1.2)
      if (now < next) return
      for (let i = 0; i < 4; i++) sing([[0, pitch], [.03, pitch * .985]], .02, .034, { delay: i * .052, attack: .008, release: .016 })
      next = now + luck(.75, 1.9)
    } }
  },
}
// A small frog that rolls its call; now and then another one answers lower.
export const frog: Performer = {
  full: 5, far: 70,
  begin({ strike }) {
    let next = 0
    return { play(now) {
      next ||= now + luck(0, 2)
      if (now < next) return
      const pitch = Math.random() < .3 ? luck(330, 370) : luck(470, 560), n = 5 + Math.floor(4 * Math.random())
      for (let i = 0; i < n; i++) strike({ tones: [[pitch * (1 + .02 * i), pitch * 1.12, .12 * Math.sin(Math.PI * (i + 1) / (n + 1)), .032]] }, { delay: i * .038 })
      next = now + luck(1.4, 4.6)
    } }
  },
}
