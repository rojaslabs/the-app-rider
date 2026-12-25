import { createLayer } from './noise'
import type { Performer } from './places'

// A car: tyres on asphalt and a quiet engine. The source brings its `pitch`, higher while it comes and
// lower once it has gone by.
export const car: Performer = {
  full: 2.5, far: 75,
  begin({ context, out, noise }) {
    const tyres = createLayer(context, noise(0), { shape: 'bandpass', hz: 620, q: .7 }, out), motor = context.createOscillator(), growl = context.createBiquadFilter(), level = context.createGain()
    motor.type = 'sawtooth'
    motor.frequency.value = 62
    growl.frequency.value = 280
    level.gain.value = 0
    motor.connect(growl).connect(level).connect(out)
    motor.start()
    tyres.level.gain.setTargetAtTime(.3, context.currentTime, .1)
    level.gain.setTargetAtTime(.22, context.currentTime, .1)
    let before = 0
    return {
      play(now, _near, { pitch = 1 }) {
        if (Math.abs(pitch - before) < .002) return
        before = pitch
        tyres.source.playbackRate.setTargetAtTime(pitch, now, .05)
        tyres.filter.frequency.setTargetAtTime(620 * pitch, now, .05)
        motor.frequency.setTargetAtTime(62 * pitch, now, .05)
      },
      end() { tyres.source.stop(); motor.stop() },
    }
  },
}
