import type { DriveFeedback } from '../core/contracts'

// Reuse the wheel noise filter: diffuse low grass rustle, brighter gravel.
const textures = {
  street: { band: 1050, gain: .045 },
  trail: { band: 2100, gain: .155 },
  offroad: { band: 470, gain: .2 },
}

export function driveMix(speed: number, feedback?: DriveFeedback) {
  const effort = feedback?.braking ? 0 : feedback?.effort ?? 0
  const rolling = Math.min(speed / 3, 1)
  const texture = textures[feedback?.surface ?? 'street']
  return {
    // With nothing to pedal, the wind is what tells the speed.
    wind: Math.min(1, speed / 10) ** 2 * (feedback?.towed ? .46 : .3),
    // Freewheel clicks per second while the bike coasts.
    ticks: !effort && !feedback?.braking && speed > .8 ? speed * 3.5 : 0,
    band: texture.band + speed * 80 + effort * 420,
    wheel: feedback?.braking ? 0 : rolling * texture.gain + effort * .085,
  }
}
