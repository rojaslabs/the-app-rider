import type { DriveFeedback } from '../core/contracts'

// The bicycle itself; what the tyres say about the ground is in floors.ts.
export function driveMix(speed: number, feedback?: DriveFeedback) {
  const effort = feedback?.braking ? 0 : feedback?.effort ?? 0
  return {
    // With nothing to pedal, the wind is what tells the speed. Behind something tall it hushes.
    wind: Math.min(1, speed / 10) ** 2 * (feedback?.towed ? .34 : .22) * (1 - .7 * (feedback?.draft ?? 0)),
    // Freewheel clicks per second while the bike coasts.
    ticks: !effort && !feedback?.braking && speed > .8 ? speed * 3.5 : 0,
    // The chain over its sprockets, brighter with speed and effort.
    band: 1050 + speed * 80 + effort * 420,
    wheel: effort * .085,
  }
}
