import type { Controls, Surface } from '../core/contracts'
import { loads, type Load } from './cargo'
import { drafting, type Still } from './draft'
import { createScoot } from './scoot'

// Fastest yaw rate at a given pace (rad/s). Standing still pivots deliberately on one foot;
// once rolling, turns open cleanly and widen with speed so the rider brakes to tighten them.
export const turnRate = (pace: number) => {
  const moving = Math.min(2.45 - .075 * pace, 10.5 / Math.max(1, pace))
  if (pace >= 1) return moving
  const t = pace * pace * (3 - 2 * pace)
  return 1.35 + (moving - 1.35) * t
}

// Wheel force (N) and drag (N per (m/s)²). The mass depends on the load.
const force = 550, drag = .86
const quick = 2, slow = .7

export function createMotion() {
  let stroke = 0
  let strength = 0
  let steering = 0
  let steerRate = 0
  const scoot = createScoot()
  let phase = .6
  // Rhythm: a fresh press as the stroke ends keeps the flow going.
  let flow = 0
  let queued = 0
  let since = Infinity
  let held = false
  // How fast any speed above pedalling pace goes away, in m/s².
  let bleed = quick

  function cutPower() {
    strength = stroke = flow = queued = 0
    since = Infinity
  }

  function advance(dt: number, speed: number, controls: Controls, surface: Surface, grade = 0, hold = 0, { mass, brake: strongest, descent, turn: nimble }: Load = loads.normal, still?: Still) {
    const { throttle, steer, brake } = controls
    const grip = surface === 'street' ? 1 : surface === 'trail' ? .84 : .76
    const rolling = mass * (surface === 'street' ? .49 : surface === 'trail' ? .88 : 1.12)
    const gravity = 9.81 * grade / Math.hypot(1, grade)
    let effort = 0
    let braking = brake || hold > 0
    // `hold` brakes on its own, only as hard as needed.
    const bite = brake || !hold ? strongest : hold
    let distance = 0
    let turn = 0
    const pressed = throttle > 0 && !held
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
    const steps = Math.ceil(dt * 120), shelter = still?.strength ?? 0, air = drag * (1 - (1 - drafting.drag) * shelter)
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
          effort = scoot.grounded ? -throttle : 0
        } else {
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
        }

        const resistance = rolling + air * pace ** 2 + mass * .09 * pace * Math.abs(steering)
        // Standing on the pedals gets a heavy load going, however steep it is.
        const shove = 1 + Math.max(0, mass - 90) / 40 * .3 * Math.max(0, 1 - pace / 2.6)
        const drive = throttle < 0 ? -.9 * force * effort : force * (1 + .09 * flow) * shove * effort
        // Apply gravity along the current direction only. Static hold prevents rollback.
        const direction = Math.sign(speed || drive)
        const acceleration = (grip * Math.abs(drive) - resistance) / mass - direction * gravity
        const magnitude = Math.max(0, pace + h * acceleration)
        // Downhill runs faster than pedalling; the extra speed bleeds off gently.
        const own = grade < 0 ? descent : 7 + .4 * flow, top = own + Math.max(0, drafting.top - own) * shelter
        if (shelter) bleed = slow
        else if (pace <= top) bleed = quick
        let limit = Math.max(top, pace - bleed * h)
        // Close to the box, whoever is pedalling eases off just enough.
        if (shelter && still) limit = Math.min(limit, Math.max(still.cap, pace - drafting.check * shelter * h))
        speed = !direction || !magnitude ? 0 : Math.max(-1.5, Math.min(limit, direction * magnitude))
      }
      if (pace < .4) {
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
      turn += steering * h * turnRate(pace) * nimble * (1 - (1 - grip) * Math.min(1, pace / 4))
      distance += (previous + speed) * h / 2
      scoot.step(h, (previous + speed) / 2, throttle < 0 && !brake)
    }
    return { speed, distance, turn, steering, phase, effort, braking, flow, scoot: scoot.pose }
  }
  // Pulled along by something else: the cranks rest and the handlebar follows the way.
  function follow(dt: number, speed: number, turn: number) {
    cutPower()
    held = false
    bleed = slow
    steering = dt > 0 && speed > .5 ? Math.max(-1, Math.min(1, turn / dt / turnRate(speed))) : 0
    steerRate = 0
    return { speed, distance: speed * dt, turn, steering, phase, effort: 0, braking: false, flow: 0, scoot: scoot.pose }
  }
  return { advance, cutPower, follow }
}
