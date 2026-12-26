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

const pivotReach = .13, pivotSwing = .15, footRadius = .38, maxOffset = .18
type FootStep = { offset: number, from: number, to: number, swing: number }

// Alternating two-foot shuffle while pivoting the bicycle in place: each planted foot stays
// anchored to the ground as the frame rotates above it, then lifts in turn to take the next step.
export function createPivot() {
  const feet: [FootStep, FootStep] = [
    { offset: 0, from: 0, to: 0, swing: 1 },
    { offset: 0, from: 0, to: 0, swing: 1 },
  ]
  let blend = 0, wasActive = false

  function lift(foot: FootStep, target: number) {
    foot.from = foot.offset
    foot.to = target
    foot.swing = 0
  }

  function step(dt: number, active: boolean, yawRate: number, primary: 0 | 1) {
    if (dt <= 0) return
    if (active && !wasActive && blend < .2) {
      // Pre-position the descending foot at the start of its stride so both feet alternate naturally.
      const secondary: 0 | 1 = primary === 0 ? 1 : 0
      const side = secondary === 0 ? -1 : 1, dir = Math.sign(yawRate)
      if (dir) feet[secondary]!.offset = side * dir * pivotReach
    }
    wasActive = active
    blend += (Number(active) - blend) * (1 - Math.exp(-(active ? 10 : 7) * dt))
    if (blend < .002 && !active) {
      blend = 0
      for (const f of feet) { f.offset = f.from = f.to = 0; f.swing = 1 }
      return
    }
    const dYaw = active ? yawRate * dt : 0
    const order: readonly (0 | 1)[] = primary === 0 ? [0, 1] : [1, 0]
    for (const index of order) {
      const f = feet[index]!, other = feet[1 - index]!, side = index === 0 ? -1 : 1
      if (f.swing < 1) {
        f.swing = Math.min(1, f.swing + dt / pivotSwing)
        const s = f.swing * f.swing * (3 - 2 * f.swing)
        f.offset = f.from + (f.to - f.from) * s
      } else if (active && Math.abs(dYaw) > 1e-6) {
        f.offset = Math.max(-maxOffset, Math.min(maxOffset, f.offset - side * dYaw * footRadius))
        if (Math.abs(f.offset) >= pivotReach && other.swing === 1) {
          lift(f, -Math.sign(f.offset) * pivotReach)
        }
      } else if (!active) {
        if (Math.abs(f.offset) > .02 && other.swing === 1) lift(f, 0)
        else f.offset *= Math.exp(-8 * dt)
      }
    }
  }

  const pose = (index: 0 | 1) => {
    const f = feet[index]!
    return { offset: f.offset, lift: f.swing < 1 ? Math.sin(Math.PI * f.swing) : 0 }
  }

  return {
    step,
    get active() { return blend },
    get feet(): readonly [{ offset: number, lift: number }, { offset: number, lift: number }] {
      return [pose(0), pose(1)]
    },
  }
}
