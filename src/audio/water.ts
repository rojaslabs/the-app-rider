import { createLayer } from './noise'
import type { Performer } from './places'

const luck = (low: number, high: number) => low + (high - low) * Math.random()

// A stretch of shore: each wave swells, breaks softly and draws back over the sand, in its own time.
export const waves: Performer = {
  full: 6, far: 75,
  begin({ context, out, noise }) {
    const swell = createLayer(context, noise(.1), { shape: 'lowpass', hz: 330, q: .4 }, out), lace = createLayer(context, noise(.35), { shape: 'bandpass', hz: 1150, q: .7 }, out)
    let next = 0
    swell.level.gain.value = .13
    return {
      play(now) {
        next ||= now + luck(0, 2.5)
        if (now < next) return
        const size = luck(.6, 1), rise = luck(.8, 1.4)
        swell.level.gain.setTargetAtTime(.62 * size, now, rise * .5)
        swell.level.gain.setTargetAtTime(.13, now + rise, .9)
        swell.filter.frequency.setTargetAtTime(720, now, rise * .5)
        swell.filter.frequency.setTargetAtTime(330, now + rise, .9)
        lace.level.gain.setTargetAtTime(.17 * size, now + rise * .6, .2)
        lace.level.gain.setTargetAtTime(0, now + rise + .2, .5)
        next = now + rise + luck(1.9, 4.2)
      },
      end() { swell.source.stop(); lace.source.stop() },
    }
  },
}

// Water that slaps against piles and hulls below a deck.
export const lapping: Performer = {
  full: 4, far: 26,
  begin({ hiss, blip }) {
    let next = 0
    return { play(now) {
      if (now < next) return
      hiss(luck(380, 620), luck(.18, .36), luck(.2, .34), 0, .8)
      if (Math.random() < .6) blip(luck(240, 330), .13, .07, luck(.05, .15), luck(380, 480))
      next = now + luck(.5, 1.7)
    } }
  },
}

// A brook over its stones: a low run of water full of bubbles.
export const brook: Performer = {
  full: 3, far: 34,
  begin({ context, out, noise, scatter }) {
    const run = createLayer(context, noise(.15), { shape: 'bandpass', hz: luck(520, 660), q: .6 }, out)
    const bubbles = createLayer(context, scatter({ rate: 24, low: 380, high: 1250, fade: .018, rise: 1.4 }), { shape: 'lowpass', hz: 2000 }, out)
    bubbles.source.playbackRate.value = luck(.85, 1.15)
    run.level.gain.setTargetAtTime(.09, context.currentTime, .2)
    bubbles.level.gain.setTargetAtTime(.14, context.currentTime, .2)
    return { play() { /* It runs by itself. */ }, end() { run.source.stop(); bubbles.source.stop() } }
  },
}

// Water falling from a height: weight first, and only a little spray.
export const cascade: Performer = {
  full: 5, far: 115,
  begin({ context, out, noise }) {
    const parts = ([[0, 'lowpass', 230, .6, .42], [0, 'bandpass', 600, 1, .34], [.3, 'bandpass', 1300, 1.2, .045]] as const).map(([grain, shape, hz, q, gain]) => {
      const layer = createLayer(context, noise(grain), { shape, hz, q }, out)
      layer.level.gain.setTargetAtTime(gain, context.currentTime, .2)
      return layer
    })
    let next = 0
    return {
      // It comes down in surges.
      play(now) {
        if (now < next) return
        parts[1]!.level.gain.setTargetAtTime(luck(.27, .41), now, .4)
        next = now + luck(.4, 1.1)
      },
      end() { for (const { source } of parts) source.stop() },
    }
  },
}

// A stone plaza fountain: bright tumbling veil and sparkling droplets into three basins.
export const fountain: Performer = {
  full: 5, far: 48,
  begin({ context, out, noise, scatter }) {
    const veil = createLayer(context, noise(.2), { shape: 'bandpass', hz: 1280, q: .7 }, out)
    const drops = createLayer(context, scatter({ rate: 34, low: 760, high: 2200, fade: .014, rise: 1.5 }), { shape: 'lowpass', hz: 2800 }, out)
    veil.level.gain.setTargetAtTime(.14, context.currentTime, .25)
    drops.level.gain.setTargetAtTime(.18, context.currentTime, .25)
    return {
      play() { /* Continuous gentle splash. */ },
      end() { veil.source.stop(); drops.source.stop() },
    }
  },
}
