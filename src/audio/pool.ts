// `guest`: part of the surroundings, not of the ride.
export type Voice = { start: number, end: number, loud: number, guest?: boolean, stop(now: number): void }

const least = (voices: Voice[]) => voices.reduce((a, b) => b.loud < a.loud ? b : a)

// Short sounds playing or about to. When there is no room for another one, the weakest gives way: what
// is far away arrives weak, so it goes first. The surroundings keep to `guests` of them, and whatever
// the ride needs is theirs to give.
export function createPool(most = 24, guests = 10) {
  let voices: Voice[] = []
  // Everyone playing at the first moment of `rivals` with no room left for more than `room`, counting from `start`.
  function crowd(rivals: Voice[], start: number, room: number) {
    if (rivals.length < room) return
    // It can only fill up when one of them comes in.
    for (const at of [start, ...rivals.map(o => o.start).filter(o => o > start)]) {
      const together = rivals.filter(o => o.start <= at && o.end > at)
      if (together.length >= room) return together
    }
    return
  }
  return {
    most, guests,
    // Whether there is room between `start` and `end` for something this loud.
    admit(now: number, start: number, end: number, loud: number, guest = false) {
      voices = voices.filter(o => o.end > now)
      const leaving: Voice[] = []
      let rivals = voices.filter(o => o.start < end && o.end > start)
      const drop = (voice: Voice) => { leaving.push(voice); rivals = rivals.filter(o => o !== voice) }
      if (guest) for (;;) {
        const full = crowd(rivals.filter(o => o.guest), start, guests)
        if (!full) break
        const weakest = least(full)
        if (weakest.loud >= loud) return false
        drop(weakest)
      }
      for (let full = crowd(rivals, start, most); full; full = crowd(rivals, start, most)) {
        const visitors = full.filter(o => o.guest)
        if (guest && !visitors.length) return false
        const weakest = least(visitors.length ? visitors : full)
        if (weakest.loud >= loud && (guest || !weakest.guest)) return false
        drop(weakest)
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
