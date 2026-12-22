import type { DriveFeedback, Vehicle } from '../core/contracts'

export function driveMix(vehicle: Vehicle, speed: number, feedback?: DriveFeedback) {
  const effort = feedback?.braking ? 0 : feedback?.effort ?? 0
  const rolling = Math.min(speed / 3, 1)
  const bike = vehicle === 'bike'
  return {
    pitch: 48 + speed * 3.5 + effort * 38,
    engine: bike ? 0 : rolling * .045 + effort * .115,
    band: 1050 + speed * 80 + effort * 420,
    wheel: bike && !feedback?.braking ? rolling * .045 + effort * .085 : 0,
  }
}
