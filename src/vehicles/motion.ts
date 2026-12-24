import type { Controls, Surface, Vehicle } from '../core/contracts'
import { createScoot } from './scoot'

// Fastest yaw rate at a given pace (rad/s). A bicycle can only lean so far, so its
// turns widen with speed; the rider brakes to tighten them.
export const turnRate = (bike: boolean, pace: number) =>
  Math.min(2.45 - .075 * pace, bike ? 10.5 / Math.max(1, pace) : Infinity)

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
  let steerRate = 0
  const scoot = createScoot()
  let phase = .6
  // Rhythm: a fresh press as the stroke ends keeps the flow going.
  let flow = 0
  let queued = 0
  let since = Infinity
  let held = false

  function cutPower() {
    engine = strength = stroke = flow = queued = 0
    since = Infinity
  }

  function advance(dt: number, speed: number, controls: Controls, surface: Surface, grade = 0, hold = 0) {
    const { throttle, steer, brake } = controls
    const grip = surface === 'street' ? 1 : surface === 'trail' ? .84 : .76
    const rolling = mass * (surface === 'street' ? .49 : surface === 'trail' ? .88 : 1.12)
    const gravity = 9.81 * grade / Math.hypot(1, grade)
    let effort = 0
    let braking = brake || hold > 0
    // `hold` brakes on its own, only as hard as needed.
    const bite = brake || !hold ? 16 : hold
    let distance = 0
    let turn = 0
    const pressed = bike && throttle > 0 && !held
    held = throttle > 0
    let timed = false
    if (pressed && !brake && speed >= 0) {
      if (stroke > 0 && stroke <= .45 && !queued) {
        queued = throttle
        flow = Math.min(3, flow + 1)
      } else if (!stroke && since <= .25) {
        timed = true
        flow = Math.min(3, flow + 1)
      } else if (stroke > .45) flow = 0
    }
    const steps = Math.ceil(dt * 120)
    for (let i = 0; i < steps; i++) {
      const h = dt / steps
      const previous = speed
      const pace = Math.abs(speed)
      braking = brake || hold > 0 || speed * throttle < 0
      if (braking || throttle < 0) cutPower()
      if (braking) {
        effort = 0
        speed = pace <= bite * h ? 0 : Math.sign(speed) * (pace - bite * h)
      } else {
        if (throttle < 0) {
          // The bicycle has no reverse: only a foot on the ground can push it.
          effort = !bike || scoot.grounded ? -throttle : 0
        } else if (bike) {
          // One press commits a half revolution. A held control or a timed press starts the next.
          if (!stroke && (throttle > 0 || queued)) {
            // Just holding the pedal slowly loses the flow.
            if (!queued && !timed) flow = Math.max(0, flow - 1)
            stroke = 1
            strength = queued || throttle
            queued = 0
            timed = false
          }
          effort = 0
          if (stroke) {
            const fraction = Math.min(stroke, h / (.39 - .015 * pace))
            effort = strength * (.56 + .44 * Math.sin(Math.PI * (stroke - fraction / 2)))
            phase += fraction * Math.PI
            stroke -= fraction
            since = 0
          } else {
            since += h
            if (since > .9) flow = 0
          }
        } else {
          engine = throttle ? engine + (throttle - engine) * (1 - Math.exp(-h / .32)) : 0
          effort = engine
        }

        const resistance = rolling + drag * pace ** 2 + mass * (bike ? .09 : .04) * pace * Math.abs(steering)
        const drive = throttle < 0 ? -(bike ? .9 : .66) * force * effort : force * (1 + .09 * flow) * effort
        // Apply gravity along the current direction only. Static hold prevents rollback.
        const direction = Math.sign(speed || drive)
        const acceleration = (grip * Math.abs(drive) - resistance) / mass - direction * gravity
        const magnitude = Math.max(0, pace + h * acceleration)
        // Downhill runs faster than pedalling; the extra speed bleeds off gently.
        const limit = bike ? Math.max(grade < 0 ? 10 : 7 + .4 * flow, pace - 2 * h) : 12
        speed = !direction || !magnitude ? 0 : Math.max(bike ? -1.5 : -2.5, Math.min(limit, direction * magnitude))
      }
      if (!bike) {
        // Direct steering at walking pace, with increasing inertia at road speed.
        const response = pace * mass / 18000
        steering = response < .01 ? steer : steering + (steer - steering) * (1 - Math.exp(-h / response))
      } else if (pace < .4) {
        steering = steer
        steerRate = 0
      } else {
        // Roll into and out of the lean smoothly, never past the requested turn.
        const omega = 11.5 - .5 * pace
        steerRate += ((steer - steering) * omega ** 2 - 2 * omega * steerRate) * h
        steering += steerRate * h
        // Coast through a corner with the inside pedal raised.
        if (!stroke && Math.abs(steering) * pace > 2) {
          const goal = steering > 0 ? 0 : Math.PI
          const delta = Math.atan2(Math.sin(goal - phase), Math.cos(goal - phase))
          phase += Math.max(-5 * h, Math.min(5 * h, delta))
        }
      }
      turn += steering * h * turnRate(bike, pace) * (1 - (1 - grip) * Math.min(1, pace / 4))
      distance += (previous + speed) * h / 2
      if (bike) scoot.step(h, (previous + speed) / 2, throttle < 0 && !brake)
    }
    return { speed, distance, turn, steering, phase, effort, braking, flow, scoot: scoot.pose }
  }
  return { advance, cutPower }
}
