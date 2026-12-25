import { createLayer } from './noise'
import type { Performer } from './places'

const luck = (low: number, high: number) => low + (high - low) * Math.random()

// Sails that sweep past, one every 2.86 s as they are drawn, and wooden gears behind them.
export const mill: Performer = {
  full: 8, far: 135,
  begin({ context, out, noise, strike }) {
    const sweep = createLayer(context, noise(.1), { shape: 'bandpass', hz: 340, q: .8 }, out), every = Math.PI / 2 / .55
    let next = 0, turn = 0
    return {
      play(now) {
        if (now < next) return
        next = (next && now - next < .5 ? next : now) + every
        sweep.level.gain.setTargetAtTime(.3, now, .35)
        sweep.level.gain.setTargetAtTime(.02, now + .8, .4)
        for (const [delay, share] of [[.1, 1], [.1 + every / 2, .7]] as const) strike({ tones: [[138, 112, .34, .09], [276, 250, .11, .05]], noise: [560, 1, .17, .05] }, { gain: share, delay })
        // The main shaft asks for grease.
        if (turn++ % 3 === 0) for (let i = 0; i < 7; i++) strike({ tones: [[228 + 9 * i, 224 + 9 * i, .055, .06]] }, { gain: Math.sin(Math.PI * (i + 1) / 8), delay: 1.1 + i * .055 })
      },
      end() { sweep.source.stop() },
    }
  },
}

// The bell of the hermitage: five strokes and silence. Whoever rings it says when.
export const chapel: Performer = {
  full: 20, far: 430,
  begin({ blip }) {
    let next = 0, strokes = 5
    return { play(now) {
      next ||= now + .1
      if (!strokes || now < next - .1) return
      const delay = Math.max(0, next - now), hz = 392
      for (const [ratio, gain, length] of [[.5, .1, 3.2], [1, .16, 2.4], [1.19, .07, 1.7], [2, .06, 1.1]] as const) blip(hz * ratio, gain, length, delay)
      next += 2.5
      strokes--
    } }
  },
}

// Isla Brisa clock tower: a four-note chime phrase followed by two warm bronze hour strokes.
export const clock: Performer = {
  full: 18, far: 240,
  begin({ blip }) {
    const notes = [
      [659, .11, 1.5, .75], [523, .11, 1.5, .75], [587, .11, 1.5, .75], [392, .12, 2.0, 1.4],
      [262, .18, 2.9, 1.8], [262, .18, 3.1, 2.0],
    ] as const
    let next = 0, step = 0
    return { play(now) {
      next ||= now + .1
      if (step >= notes.length || now < next - .1) return
      const [hz, gain, length, gap] = notes[step++]!, delay = Math.max(0, next - now)
      for (const [ratio, share, fade] of [[1, 1, 1], [2, .35, .62], [2.4, .18, .42]] as const) blip(hz * ratio, gain * share, length * fade, delay)
      next += gap
    } }
  },
}

// A moored boat: the hull nudges its fender, ropes stretch and a halyard taps the mast.
export const boat: Performer = {
  full: 5, far: 70,
  begin({ strike, hiss }) {
    let next = 0
    return { play(now) {
      next ||= now + luck(0, 2)
      if (now < next) return
      const what = Math.random()
      if (what < .4) strike({ tones: [[124, 96, .36, .12]], noise: [420, .8, .18, .08] })
      else if (what < .7) for (let i = 0; i < 5; i++) strike({ tones: [[172 + 11 * i, 176 + 11 * i, .08, .07]] }, { delay: i * .06 })
      else for (let i = 0; i < 2 + Math.round(Math.random()); i++) strike({ tones: [[1240, 1235, .026, .12], [1870, 1862, .009, .08]] }, { delay: i * luck(.25, .4) })
      hiss(luck(380, 560), luck(.14, .26), .28, luck(0, .3), .8)
      next = now + luck(1.3, 3.6)
    } }
  },
}
// The bell of a boat that rocks, heard over the whole bay.
export const harbour: Performer = {
  full: 15, far: 260,
  begin({ blip }) {
    let next = 0
    return { play(now) {
      next ||= now + luck(2, 8)
      if (now < next) return
      for (const [delay, share] of [[0, 1], [luck(.7, 1), .6]] as const) for (const [ratio, gain, length] of [[1, .09, 1.5], [2.4, .02, .6]] as const) blip(587 * ratio, gain * share, length, delay)
      next = now + luck(16, 38)
    } }
  },
}

// Sheep at the fold: a bleat here and there, and small bells while they graze.
export const flock: Performer = {
  full: 10, far: 150,
  begin({ sing, strike }) {
    let bleat = 0, bell = 0
    return { play(now) {
      bleat ||= now + luck(.5, 4)
      if (now >= bleat) {
        const pitch = luck(330, 470), long = luck(.45, .75)
        sing([[0, pitch * .94], [.08, pitch], [long, pitch * .86]], .1, long, { attack: .05, release: .16, shape: 'triangle', tremble: [8.5, .045] })
        bleat = now + luck(3, 9)
      }
      if (now < bell) return
      const hz = [560, 640, 705][Math.floor(3 * Math.random())]!
      strike({ tones: [[hz, hz * .99, .045, .16], [hz * 1.52, hz * 1.5, .016, .09]] })
      bell = now + luck(.5, 2.6)
    } }
  },
}

// Motor, chain and creaking cabins of the big wheel.
export const rides: Performer = {
  full: 8, far: 80,
  begin({ context, out, noise, strike }) {
    const hum = createLayer(context, noise(0), { shape: 'bandpass', hz: 170, q: 2 }, out)
    hum.level.gain.setTargetAtTime(.6, context.currentTime, .3)
    let next = 0
    return {
      play(now) {
        if (now < next) return
        strike({ tones: [[luck(196, 240), luck(210, 260), .07, .16]], noise: [640, 1.4, .05, .08] })
        next = now + luck(1.4, 3.8)
      },
      end() { hum.source.stop() },
    }
  },
}
