// Keeps sixty frames a second by drawing fewer pixels, and only when there is no other way. It looks at
// the time between frames, never at what the card is: a fast one stays at full sharpness for ever.
export const steady = {
  levels: [1, .88, .77, .68, .6], // of the sharpness that the screen allows
  window: 30, // frames looked at before deciding anything
  late: 17.9, early: 17.2, // milliseconds per frame, on average, to go down or to be fine
  calm: 6000, // that long without a late frame before trying to go up
  patience: 120_000, // the longest it waits to try again something that did not work
  worth: .04, // a step down has to save at least this share of the frame, or pixels were not the problem
}

export function createSteady() {
  const times: number[] = []
  let level = 0, clock = 0, good = 0, wait = steady.calm, raised = -Infinity, before: { level: number, mean: number } | undefined, rest = 0
  return {
    get scale() { return steady.levels[level]! },
    // Once per frame with the milliseconds since the last one. Returns whether the scale has changed.
    frame(ms: number) {
      // Coming back from another tab, or something else that says nothing about the drawing.
      if (ms > 250) { times.length = 0; return false }
      clock += ms
      times.push(ms)
      if (times.length < steady.window) return false
      // A handful of slow frames belong to the scenery being built, not to the number of pixels.
      // Ignore one isolated stall, but count repeated missed refreshes even on a 60 Hz screen.
      const sorted = times.splice(0).sort((a, b) => a - b).slice(0, -1)
      const mean = sorted.reduce((sum, v) => sum + Math.min(v, 50), 0) / sorted.length
      if (clock < rest) return false
      if (mean > steady.late) {
        good = 0
        // Went up too soon: next time it waits for longer.
        if (clock - raised < 8000) wait = Math.min(steady.patience, wait * 2)
        if (before && mean > before.mean * (1 - steady.worth)) {
          // Two steps for nothing: whatever is slow, it is not this. Give the sharpness back.
          if (level - before.level >= 2) {
            level = before.level
            before = undefined
            rest = clock + 30_000
            return true
          }
        } else before = { level, mean }
        if (level === steady.levels.length - 1) return false
        level++
        return true
      }
      before = undefined
      good = mean < steady.early ? good + mean * steady.window : 0
      if (!level || good < wait) return false
      good = 0
      raised = clock
      level--
      return true
    },
  }
}
