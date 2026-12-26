import type { Mood, Player } from './player'
import type { SongId } from './songs'

// Matched by integrated loudness. The music bus also follows menu volume and nearby performers.
export const recordings = {
  folk: .23, rain: .28, summit: .45,
}
type Track = keyof typeof recordings
export function recordingFor(id: SongId): Track {
  if (id === 'waltz') return 'summit'
  return id === 'return' || id === 'bossa' ? 'folk' : 'rain'
}

type Score = Pick<Player, 'start' | 'finish' | 'feed' | 'follow' | 'playing' | 'ending'>

// Stream only one track. The synthesized score remains available offline, for menu previews
// and between two moments that would otherwise play the same recording back to back.
export function createAlbum(context: AudioContext, out: AudioNode, band: Score) {
  let current: ReturnType<typeof stream> | undefined, previous: Track | undefined, pace = 0
  function stream(id: SongId, track: Track) {
    const clip = new Audio(new URL('music/' + track + '.mp3', document.baseURI).href)
    const source = context.createMediaElementSource(clip), gain = context.createGain()
    source.connect(gain).connect(out)
    gain.gain.value = 0
    let end = Infinity
    function follow() {
      if (!Number.isFinite(end)) gain.gain.setTargetAtTime(recordings[track] * (.55 + .45 * pace), context.currentTime, .6)
    }
    function release() {
      clip.onended = clip.onerror = null
      clip.pause()
      clip.removeAttribute('src')
      clip.load()
      source.disconnect()
      gain.disconnect()
      current = undefined
    }
    function fallback() {
      if (current?.clip !== clip) return
      release()
      previous = undefined
      if (!Number.isFinite(end)) band.start(id)
    }
    clip.onended = release
    clip.onerror = fallback
    follow()
    void clip.play().catch(fallback)
    return {
      id, clip, release, follow,
      get ending() { return Number.isFinite(end) },
      finish() {
        const now = context.currentTime
        const seconds = Math.max(.5, Math.min(10, (clip.duration || 120) - clip.currentTime))
        end = now + seconds
        gain.gain.setTargetAtTime(0, now + Math.max(0, seconds - 3), .5)
      },
      feed() { if (context.currentTime >= end) release() },
    }
  }
  return {
    get playing() { return current?.id ?? band.playing },
    get ending() { return current?.ending ?? band.ending },
    start(id: SongId, delay?: number) {
      const track = recordingFor(id)
      if (delay !== undefined || track === previous) {
        previous = undefined
        band.start(id, delay)
        return
      }
      previous = track
      current = stream(id, track)
    },
    follow(mood: Mood) {
      pace = mood.pace
      if (current) current.follow()
      else band.follow(mood)
    },
    feed() { if (current) current.feed(); else band.feed() },
    finish(phrase?: number) { if (current) current.finish(); else band.finish(phrase) },
    dispose() { current?.release() },
  }
}
