import { halfWheelbase } from './contact'

const gravity = 9.81, maxLaunch = 1.1
const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x))

// Springs per unit of carried mass (1/s²), damping (1/s) and visible wheel stroke in
// metres. Soft and close to critical damping: the frame floats over a kerb without a rebound.
type Spring = { stiffness: number, damping: number, stroke: number }
const fork: Spring = { stiffness: 130, damping: 20, stroke: .06 }
const rigid: Spring = { stiffness: 190, damping: 25, stroke: .035 }

type Load = {
  accel?: number // forward acceleration in m/s²
  knock?: number // frontal impact, 0..1
  rough?: readonly [front: number, rear: number] // small lumps under each tyre
  air?: number // share of gravity off the ground
}

// Each axle carries its share of the bicycle on a damped spring. The wheel follows the
// ground, or falls when it drops away, while the frame above moves on its own.
export function createSuspension() {
  const axles = [fork, rigid].map(spring => ({
    spring, y: 0, speed: 0, body: 0, bodySpeed: 0, ground: 0, floor: 0, change: 0, trend: 0,
    // A hop on its way, the seconds until this wheel follows, and whether it is off the ground.
    push: 0, wait: 0, flying: false,
  }))
  let ready = false, centre = 0, rising = 0, sag = 0, sagSpeed = 0

  function step(dt: number, front: number, rear: number, { accel = 0, knock = 0, rough = [0, 0], air = 1 }: Load = {}) {
    const grounds = [front, rear]
    // Snap on the first frame and after the bicycle is moved elsewhere. A wheel in the air
    // over a steep bank is not that: it falls until it lands.
    if (!ready || grounds.some((g, i) => Math.abs(g - axles[i]!.ground) > .6)) {
      axles.forEach((w, i) => {
        const y = grounds[i]!
        Object.assign(w, { y, body: y, ground: y, floor: y, speed: 0, bodySpeed: 0, change: 0, trend: 0, push: 0, flying: false })
      })
      centre = (front + rear) / 2
      rising = sag = sagSpeed = 0
      ready = true
    }
    let bump = 0, landed = 0
    if (dt > 0) {
      const steps = Math.ceil(dt * 240), h = dt / steps
      // Braking dives onto the fork; pedalling squats gently on the rear.
      const transfer = accel < 0 ? Math.max(-8, accel) * .4 : Math.min(8, accel) * .15
      axles.forEach((w, i) => {
        const { stiffness, damping } = w.spring
        const ground = grounds[i]!
        const change = ground - w.ground
        // A sudden rise, beyond the slope already being climbed, is a knock on the wheel.
        if (!w.flying) bump = Math.max(bump, change - Math.max(0, w.change))
        w.ground = ground
        w.change = change
        const from = w.floor, to = ground + rough[i]!
        const climb = clamp((to - from) / dt, -3, maxLaunch * (1 + .9 * (1 - air)))
        const load = i ? transfer : -transfer
        if (!i) w.bodySpeed -= .7 * knock
        for (let n = 1; n <= steps; n++) {
          // Damping follows the general slope, so a sharp edge does not kick the frame.
          w.trend += (climb - w.trend) * (1 - Math.exp(-6 * h))
          if (w.push && (w.wait -= h) <= 0) {
            // The rider pulls the frame up, and the wheel comes along hanging from it.
            w.bodySpeed = Math.max(0, w.trend) + w.push
            w.speed = w.bodySpeed - .5
            w.push = 0
            w.flying = true
          }
          // Well off the ground nothing holds the frame up: it falls with the wheel.
          const held = w.flying ? 0 : 1 - clamp((w.y - from - .17) / .15, 0, 1)
          const push = held * Math.max(0, gravity + stiffness * (w.y - w.body) + damping * (w.trend - w.bodySpeed))
          // Something light floats a little before it comes down.
          const pull = gravity * (held + (1 - held) * air)
          w.bodySpeed += (push - pull - load) * h
          w.body += w.bodySpeed * h
          w.speed -= (pull + 6 * push) * h
          const floor = from + (to - from) * n / steps
          w.y += w.speed * h
          if (w.y <= floor) {
            if (w.flying) {
              w.flying = false
              landed = Math.max(landed, w.trend - w.bodySpeed)
            }
            // Landing after a drop thumps like a lump in the road.
            if (w.bodySpeed < w.trend - 1.6) bump = Math.max(bump, clamp((w.trend - w.bodySpeed) * .014, 0, .05))
            w.y = floor
            w.speed = climb
          }
          // Fully extended, the wheel hangs from the frame.
          const droop = gravity / stiffness
          if (w.body - w.y > droop) {
            w.y = w.body - droop
            w.speed = w.bodySpeed
          }
          // Bump stop: a hard landing never buries the frame.
          const lowest = w.y - .17
          if (w.body < lowest) {
            w.body = lowest
            w.bodySpeed = Math.max(w.bodySpeed, w.trend)
          }
        }
        w.floor = to
      })
      const next = (axles[0]!.body + axles[1]!.body) / 2
      const speed = (next - centre) / dt
      // The rider's legs and arms absorb what is left, a little later than the frame.
      sagSpeed -= clamp(speed - rising, -1.6, 1.6) * .55
      for (let i = 0; i < 4; i++) {
        sagSpeed += (-170 * sag - 15 * sagSpeed) * dt / 4
        sag += sagSpeed * dt / 4
      }
      sag = clamp(sag, -.1, .05)
      centre = next
      rising = speed
    }
    const [a, b] = [axles[0]!, axles[1]!]
    return {
      // Height and pitch of the frame. `travel` lifts each wheel back onto the ground.
      height: (a.body + b.body) / 2,
      pitch: Math.asin(clamp((a.body - b.body) / (2 * halfWheelbase), -.6, .6)),
      travel: [Math.min(a.spring.stroke, a.y - a.body), Math.min(b.spring.stroke, b.y - b.body)] as const,
      sag,
      bump: Math.max(0, bump),
      // Metres under the lower wheel while hopping, and how fast it came down on this frame.
      air: axles.some(w => w.flying) ? Math.max(0, Math.min(a.y - a.floor, b.y - b.floor)) : undefined, landed,
    }
  }
  return {
    step,
    // Off the ground at `speed` m/s, the front wheel first. The rear one follows a little slower, so
    // that both come down almost together.
    hop(speed: number) { axles.forEach((w, i) => { w.push = speed - i * .33; w.wait = i * .08 }) },
    get flying() { return axles.some(w => w.flying || w.push > 0) },
    reset() { ready = false },
  }
}
