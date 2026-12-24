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
