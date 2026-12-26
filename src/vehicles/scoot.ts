const reach = .23, swingTime = .22

// Backing up with one foot: it stays put on the ground while the bicycle rolls past,
// then lifts and steps back for the next push. `offset` is metres behind its resting spot.
export function createScoot() {
  let offset = 0, from = 0, to = 0, swing = 1

  function lift(target: number) {
    from = offset
    to = target
    swing = 0
  }

  function step(h: number, speed: number, pushing: boolean) {
    if (swing < 1) {
      swing = Math.min(1, swing + h / swingTime)
      offset = from + (to - from) * swing * swing * (3 - 2 * swing)
    } else if (speed < 0) {
      offset += speed * h
      if (offset <= -reach) lift(reach)
    } else if (speed > 0) offset *= Math.exp(-6 * h)
    else if (!pushing && Math.abs(offset) > .02) lift(0)
  }

  return {
    step,
    get grounded() { return swing === 1 },
    get pose() { return { offset, lift: swing < 1 ? Math.sin(Math.PI * swing) : 0 } },
  }
}
export type Scoot = ReturnType<typeof createScoot>['pose']

const pivotReach = .15, pivotSwing = .16, footRadius = .38, maxOffset = .19

// Single-foot pivot while turning the bicycle in place: smoothly switches to the inside foot
// matching the turn direction (left foot for left turns, right foot for right turns), anchors
// that shoe on the ground as the frame rotates, and lifts it in short steps to keep turning.
export function createPivot() {
  let offset = 0, from = 0, to = 0, swing = 1
  let active = 0
  let weights: [number, number] = [1, 0]
  let lean = -1
  let started = false
  let steppingSide: -1 | 1 = -1

  function lift(target: number) {
    from = offset
    to = target
    swing = 0
  }

  function step(dt: number, turning: boolean, yawRate: number, side: -1 | 1) {
    const targetIndex: 0 | 1 = side < 0 ? 0 : 1
    if (!started) {
      weights = targetIndex === 0 ? [1, 0] : [0, 1]
      lean = side
      steppingSide = side
      started = true
    }
    if (dt <= 0) return
    if (side !== steppingSide) {
      // Fresh foot coming down on the new side starts centred and ready to push.
      steppingSide = side
      offset = from = to = 0
      swing = 1
    }
    const swap = 1 - Math.exp(-12 * dt)
    weights[0] += ((targetIndex === 0 ? 1 : 0) - weights[0]) * swap
    weights[1] += ((targetIndex === 1 ? 1 : 0) - weights[1]) * swap
    if (weights[0] < .002) weights[0] = 0
    if (weights[1] < .002) weights[1] = 0
    if (weights[0] > .998) weights[0] = 1
    if (weights[1] > .998) weights[1] = 1
    lean += (side - lean) * (1 - Math.exp(-9 * dt))
    active += (Number(turning) - active) * (1 - Math.exp(-(turning ? 10 : 7) * dt))

    const dYaw = turning ? yawRate * dt : 0
    if (swing < 1) {
      swing = Math.min(1, swing + dt / pivotSwing)
      const s = swing * swing * (3 - 2 * swing)
      offset = from + (to - from) * s
    } else if (turning && weights[targetIndex] > .7 && Math.abs(dYaw) > 1e-6) {
      // Keep the inside shoe anchored to the ground as the bicycle rotates around it.
      offset = Math.max(-maxOffset, Math.min(maxOffset, offset - side * dYaw * footRadius))
      if (Math.abs(offset) >= pivotReach) lift(-Math.sign(offset) * pivotReach)
    } else if (!turning) {
      if (Math.abs(offset) > .02) lift(0)
      else offset *= Math.exp(-8 * dt)
    }
  }

  return {
    step,
    get active() { return active },
    get lean() { return lean },
    get side() { return steppingSide },
    get weights(): readonly [number, number] { return weights },
    get pose() { return { offset, lift: swing < 1 ? Math.sin(Math.PI * swing) : 0 } },
  }
}
