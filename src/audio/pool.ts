export type Voice = { start: number, end: number, loud: number, stop(now: number): void }

// Short sounds playing or about to. When there is no room for another one, the weakest gives way: what
// is far away arrives weak, so it goes first.
export function createPool(most = 24) {
  let voices: Voice[] = []
  // Everyone playing at the first moment of `rivals` with no room left, counting from `start`.
  function crowd(rivals: Voice[], start: number) {
    if (rivals.length < most) return
    // It can only fill up when one of them comes in.
    for (const at of [start, ...rivals.map(o => o.start).filter(o => o > start)]) {
      const together = rivals.filter(o => o.start <= at && o.end > at)
      if (together.length >= most) return together
    }
    return
  }
  return {
    most,
    // Whether there is room between `start` and `end` for something this loud.
    admit(now: number, start: number, end: number, loud: number) {
      voices = voices.filter(o => o.end > now)
      const leaving: Voice[] = []
      let rivals = voices.filter(o => o.start < end && o.end > start)
      for (let full = crowd(rivals, start); full; full = crowd(rivals, start)) {
        const weakest = full.reduce((a, b) => b.loud < a.loud ? b : a)
        if (weakest.loud >= loud) return false
        leaving.push(weakest)
        rivals = rivals.filter(o => o !== weakest)
      }
      leaving.forEach(o => { o.stop(now) })
      if (leaving.length) voices = voices.filter(o => !leaving.includes(o))
      return true
    },
    add(voice: Voice) { voices.push(voice) },
    playing: (at: number) => voices.filter(o => o.start <= at && o.end > at).length,
  }
}
export type Pool = ReturnType<typeof createPool>
