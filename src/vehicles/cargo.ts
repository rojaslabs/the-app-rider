import type { CargoFeedback, CargoKind, LoadLook } from '../core/contracts'

// What each kind of load does to the ride. Everything not mentioned stays as with the normal one.
export type Load = {
  mass: number // rider, bicycle and load, kg
  brake: number // strongest braking, m/s²
  descent: number // top speed downhill, m/s
  air: number // share of gravity while the wheels are off the ground
  wind: number // sideways push of the strongest gust, m/s
  reach: number // metres it sticks out on each side
  unsteady: number // how much the bicycle rocks below 3 m/s
  turn: number // share of the usual turning rate
  hop?: number // share of the usual push off the ground, all of it unless told
}
const normal: Load = { mass: 90, brake: 16, descent: 10, air: 1, wind: 0, reach: 0, unsteady: 1, turn: 1 }
export const loads: Record<CargoKind, Load> = {
  normal,
  delicate: normal,
  heavy: { ...normal, mass: 130, brake: 10, descent: 12, hop: .76 },
  light: { ...normal, mass: 80, air: .6, wind: .5, hop: .86 },
  alive: normal,
  liquid: normal,
  wide: { ...normal, reach: .8, hop: .92 },
  tall: { ...normal, unsteady: 1.6, turn: 1 / 1.15, hop: .86 },
}

type Motion = {
  speed: number // m/s
  yawRate: number // rad/s, right positive
  yaw: number
  accel: number // m/s²
  bump: number, knock: number // 0..1 this frame
  bell: boolean
}
// `yaw` turns the bicycle (rad/s, right positive) and `push` carries it sideways (m/s).
export type Pull = { yaw: number, push: number }
const period = 1.2, omega = Math.PI * 2 / period, fading = 1 // a sloshing tank dies down in about 3 s
const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x))

// The load as a body of its own: what happens to it on the way, and how it answers back.
export function createCargo(random = Math.random) {
  let kind: CargoKind = 'normal', look: LoadLook | undefined, empty = false, time = 0
  let tilt = 0, side = 1, damaged = false
  let slosh = 0, sloshing = 0, wild = false
  let rest = 7, pull = 0, way = 1, calm = 0
  let gust = 0, sway = 0, swaying = 0, clear = true
  let cue: CargoFeedback['cue']

  function carry(next?: CargoKind, how: { broken?: boolean, look?: LoadLook | undefined } = {}) {
    kind = next ?? 'normal'
    empty = !next
    tilt = slosh = sloshing = pull = calm = gust = sway = swaying = 0
    wild = false
    look = how.look
    damaged = !!how.broken && kind === 'delicate'
    if (damaged) tilt = 1
    clear = true
    rest = 4 + 2 * random()
  }

  function step(dt: number, { speed, yawRate, yaw, accel, bump, knock, bell }: Motion): Pull {
    time += dt
    cue = undefined
    const pace = Math.abs(speed), moving = Math.min(1, pace / 1.5), sideways = speed * yawRate
    // Whatever stands on the rack leans outwards in a corner, a little late.
    swaying += ((-.05 * clamp(sideways, -10, 10) - sway) * 70 - 7 * swaying) * dt
    sway = clamp(sway + swaying * dt, -.8, .8)
    if (kind === 'delicate' && dt) {
      const before = tilt, corner = 1.35 * Math.max(0, Math.abs(sideways) - 3) / 7, stop = 1.2 * Math.max(0, -accel - 5) / 11
      tilt = Math.max(0, tilt + (corner + stop - tilt) * dt) + .45 * Math.max(0, bump - .08) + (knock ? .3 + .6 * knock : 0)
      if (Math.abs(sideways) > 3) side = -Math.sign(sideways)
      if (tilt >= 1) {
        tilt = 1
        if (!damaged) cue = 'crack'
        damaged = true
      } else if (tilt > .6 && before <= .6) cue = 'creak'
    }
    if (kind === 'liquid') {
      const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps, before = slosh
      for (let i = 0; i < steps; i++) {
        sloshing += (-(omega ** 2) * (slosh + .046 * sideways) - 2 * fading * sloshing) * h
        slosh = clamp(slosh + sloshing * h, -1.5, 1.5)
      }
      if (Math.abs(slosh) > .35 && Math.sign(slosh) !== Math.sign(before)) cue = 'slosh'
      // Past the brim it takes the bicycle along.
      const over = Math.abs(slosh) > .92
      if (over && !wild) cue = 'slosh'
      wild = over || (wild && Math.abs(slosh) > .6)
      return { yaw: moving * (wild ? .62 : .34) * slosh, push: moving * .5 * slosh }
    }
    if (kind === 'alive') {
      if (bell) { calm = 5; pull = 0; rest = Math.max(rest, 5 + 2 * random()); cue = 'coo' }
      calm = Math.max(0, calm - dt)
      if (pull > 0) {
        pull = Math.max(0, pull - dt)
        if (!pull) rest = 6 + 4 * random() - 1
        return { yaw: way * .5 * Math.sin(Math.PI * pull) * moving, push: 0 }
      }
      rest -= dt
      if (rest <= 0) {
        if (pace < 1) rest = 1
        else { pull = 1; way = random() < .5 ? -1 : 1; cue = 'cluck' }
      }
    }
    if (kind === 'light') {
      // Gusts come and go, from a side that slowly changes.
      const from = .7 + 1.1 * Math.sin(time * .083), strength = clamp(.45 + .6 * Math.sin(time * .67 + 1.8 * Math.sin(time * .21)), 0, 1)
      const target = strength * Math.sin(from - yaw)
      gust += (target - gust) * (1 - Math.exp(-2.6 * dt))
      return { yaw: .05 * gust * moving, push: loads.light.wind * gust * Math.min(1, pace / 2.5) }
    }
    return { yaw: 0, push: 0 }
  }

  function state(pace: number): CargoFeedback['state'] {
    switch (kind) {
      case 'delicate': return damaged ? 'damaged' : tilt > .55 ? 'risky' : tilt > .15 ? 'leaning' : 'intact'
      case 'liquid': return wild ? 'wild' : Math.abs(slosh) > .22 ? 'sloshing' : 'still'
      case 'alive': return calm ? 'calm' : pull ? 'pulling' : rest < 1 ? 'restless' : 'quiet'
      case 'light': return Math.abs(gust) > .25 ? 'gust' : 'breeze'
      case 'wide': return clear ? 'fits' : 'tight'
      case 'tall': return pace < 3 && pace > .3 ? 'wobbly' : 'steady'
      default: return 'carried'
    }
  }
  return {
    carry, step,
    get kind() { return kind },
    get look() { return look },
    get empty() { return empty },
    get load() { return loads[kind] },
    fits(value: boolean) { clear = value },
    // For the screen and the ears.
    feedback(pace: number): CargoFeedback {
      const gauge = kind === 'delicate' ? damaged ? 1 : tilt : kind === 'liquid' ? clamp(slosh, -1, 1) : kind === 'light' ? gust : kind === 'alive' ? calm / 5 : 0
      return { kind, state: state(pace), gauge, ...(cue ? { cue } : {}) }
    },
    // For the model: `lean` tilts the pile, `beat` moves whatever is alive inside.
    get pose() { return { lean: kind === 'delicate' ? side * (damaged ? 1 : tilt) : sway, slosh, gust, damaged, calm, pull: pull ? way * Math.sin(Math.PI * pull) : 0, rest, time } },
  }
}
export type Cargo = ReturnType<typeof createCargo>
