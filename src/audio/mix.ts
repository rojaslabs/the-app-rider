import type { DriveFeedback, Vehicle } from '../core/contracts'

// Reuse the wheel noise filter: diffuse low grass rustle, brighter gravel.
const textures = {
  street: { band: 1050, gain: .045 },
  trail: { band: 2100, gain: .155 },
  offroad: { band: 470, gain: .2 },
}

export function driveMix(vehicle: Vehicle, speed: number, feedback?: DriveFeedback) {
  const effort = feedback?.braking ? 0 : feedback?.effort ?? 0
  const rolling = Math.min(speed / 3, 1)
  const bike = vehicle === 'bike'
  const texture = textures[feedback?.surface ?? 'street']
  return {
    wind: Math.min(1, speed / 10) ** 2 * .3,
    // Freewheel clicks per second while the bike coasts.
    ticks: bike && !effort && !feedback?.braking && speed > .8 ? speed * 3.5 : 0,
    pitch: 48 + speed * 3.5 + effort * 38,
    engine: bike ? 0 : rolling * .045 + effort * .115,
    band: texture.band + speed * 80 + effort * 420,
    wheel: bike && !feedback?.braking ? rolling * texture.gain + effort * .085 : 0,
  }
}
