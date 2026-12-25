import { createLayer } from './noise'
import type { Performer } from './places'

const luck = (low: number, high: number) => low + (high - low) * Math.random()
// `level` of the source brings the gusts; each crown adds a flutter of its own.
const crowns = (grain: number, hz: number, q: number, gain: number): Performer => ({
  full: 5, far: 42,
  begin({ context, out, noise }) {
    const { source, filter, level } = createLayer(context, noise(grain), { shape: 'bandpass', hz, q }, out)
    let next = 0
    return {
      play(now) {
        if (now < next) return
        const breath = luck(.45, 1)
        level.gain.setTargetAtTime(gain * breath, now, .5)
        filter.frequency.setTargetAtTime(hz * (.85 + .3 * breath), now, .6)
        next = now + luck(.7, 1.9)
      },
      end() { source.stop() },
    }
  },
})
// Broad leaves that flutter, and needles that only let the air through.
export const leaves = crowns(.45, 1050, 1.3, .17)
export const pines = crowns(0, 480, .9, .2)
