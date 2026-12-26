import type { Surface } from '../core/contracts'

const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x))

// Positive roll leans left, positive steering turns right.
export function createBalance(initialSpeed: number) {
  let roll = 0, rate = 0, jolt = 0, travel = 0
  let support = Math.abs(initialSpeed) < .08 ? 1 : 0
  let planted = support === 1
  let side = -1, first = true

  function hit(speed: number, lateral: number) {
    const strength = Math.min(1, Math.abs(speed) / 6)
    const direction = Math.sign(lateral) || Math.sign(roll) || 1
    rate += direction * strength * 5.4
    jolt = strength
  }

  function step(dt: number, speed: number, steer: number, surface: Surface, bump: number,
    phase: number, effort: number, higherSide: number, unsteady = 1) {
    const pace = Math.abs(speed)
    const roughness = surface === 'offroad' ? 1 : surface === 'trail' ? .55 : 0
    const slow = Math.max(0, 1 - pace / 3.5)
    const moving = Math.min(1, pace / .65)
    travel += speed * dt
    if ((!planted || first) && speed < .12) {
      planted = true
      side = higherSide || -Math.sign(roll || rate) || -1
    } else if (speed > .32) planted = false
    else if (planted && pace < .12 && Math.abs(steer) > .05) {
      // Pivoting in place leans onto the inside foot matching the turn direction.
      side = steer > 0 ? 1 : -1
    }
    first = false
    // Speed steadies the bicycle: loose ground rocks it at walking pace, hardly at all when flying down.
    const steady = 1 / (1 + (Math.max(0, pace - 1.5) * .45) ** 2)
    const uneven = roughness * steady * (.052 * Math.sin(travel * 3.7) + .029 * Math.sin(travel * 7.1))
    const sway = speed < 0 ? 0 : slow * effort * .065 * Math.cos(phase)
    // A tall load tips over at walking pace and settles down once the wheels spin.
    const topple = 1 + (unsteady - 1) * Math.max(0, Math.min(1, (3.4 - pace) / .8))
    const heavy = (topple - 1) * (.1 * Math.sin(travel * 1.9) + .06 * Math.sin(travel * 4.3 + 1))
    const target = moving * ((uneven + sway - steer * slow * .093) * topple + heavy)
    rate += topple * Math.min(1.35, bump * 10) * (Math.sign(roll) || Math.sign(Math.cos(phase)) || 1)

    const steps = Math.ceil(dt * 120)
    for (let i = 0; i < steps; i++) {
      const h = dt / steps
      const counter = steer * roll > 0 ? Math.abs(steer) : 0
      const damping = 5.3 + Math.min(5, pace) + 12 * counter
      rate += ((target - roll) * 104 - damping * rate) * h
      roll = clamp(roll + rate * h, .36)
      if (Math.abs(roll) === .36 && rate * roll > 0) rate = 0
      support = Math.max(0, Math.min(1, support + h * (planted ? 3.6 : -5)))
      jolt *= Math.exp(-6 * h)
    }
    const foot = support * support * (3 - 2 * support)
    // The front wheel tracks the lean. At rest the planted foot arrests the drift.
    const excess = roll - clamp(roll, .032 * (1 - roughness))
    const drift = -excess * moving * (.38 + slow * .98 + roughness * .5) * Math.sign(speed) * topple
    return { roll, drift, foot, side, jolt }
  }
  return { step, hit }
}

export type Balance = ReturnType<ReturnType<typeof createBalance>['step']>
