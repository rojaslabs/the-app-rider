import type { Controls, Surface, Vehicle } from '../core/contracts'

export function createMotion(vehicle: Vehicle) {
  const bike = vehicle === 'bike'
  // Combined rider and vehicle mass (kg), wheel force (N) and drag (N per (m/s)²).
  const mass = bike ? 90 : 210
  const force = bike ? 550 : 1540
  const drag = bike ? .86 : 1.05
  let stroke = 0
  let strength = 0
  let engine = 0
  let steering = 0
  let phase = .6

  function cutPower() {
    engine = strength = stroke = 0
  }

  function advance(dt: number, speed: number, controls: Controls, surface: Surface, grade = 0) {
    const { throttle, steer, brake } = controls
    const grip = surface === 'street' ? 1 : surface === 'trail' ? .84 : .76
    const rolling = mass * (surface === 'street' ? .49 : surface === 'trail' ? .88 : 1.12)
    const gravity = 9.81 * grade / Math.hypot(1, grade)
    let effort = 0
    let braking = brake
    let distance = 0
    let turn = 0
    const steps = Math.ceil(dt * 120)
    for (let i = 0; i < steps; i++) {
      const h = dt / steps
      const previous = speed
      const pace = Math.abs(speed)
      braking = brake || speed * throttle < 0
      if (braking || throttle < 0) cutPower()
      if (braking) {
        effort = 0
        speed = pace <= 16 * h ? 0 : Math.sign(speed) * (pace - 16 * h)
      } else {
        if (throttle < 0) {
          effort = -throttle
        } else if (bike) {
          // One press commits a half revolution. Only a held control starts the next.
          if (!stroke && throttle > 0) {
            stroke = 1
            strength = throttle
          }
          effort = 0
          if (stroke) {
            const fraction = Math.min(stroke, h / (.39 - .015 * pace))
            effort = strength * (.56 + .44 * Math.sin(Math.PI * (stroke - fraction / 2)))
            phase += fraction * Math.PI
            stroke -= fraction
          }
        } else {
          engine = throttle ? engine + (throttle - engine) * (1 - Math.exp(-h / .32)) : 0
          effort = engine
        }

        const resistance = rolling + drag * pace ** 2 + mass * .04 * pace * Math.abs(steering)
        const drive = throttle < 0 ? -.66 * force * effort : force * effort
        // Apply gravity along the current direction only. Static hold prevents rollback.
        const direction = Math.sign(speed || drive)
        const acceleration = (grip * Math.abs(drive) - resistance) / mass - direction * gravity
        const magnitude = Math.max(0, pace + h * acceleration)
        speed = !direction || !magnitude ? 0 : Math.max(-2.5, Math.min(bike ? 7 : 12, direction * magnitude))
      }
      // Direct steering at walking pace, with increasing inertia at road speed.
      const response = pace * mass / 18000
      steering = response < .01 ? steer : steering + (steer - steering) * (1 - Math.exp(-h / response))
      turn += steering * h * (2.45 - .075 * pace) * (1 - (1 - grip) * Math.min(1, pace / 4))
      distance += (previous + speed) * h / 2
    }
    return { speed, distance, turn, steering, phase, effort, braking }
  }
  return { advance, cutPower }
}
