import { createBand, seeded } from './band'
import { songs, type Song, type SongId } from './songs'

// How the ride goes: `pace` from 0 to 1, deliveries made and how dark it is.
export type Mood = { pace: number, orders: number, night: number }
export const joins = ({ layers }: Song, i: number, { pace, orders, night }: Mood) => { const { from, order = 0, dark } = layers[i]!; return orders < order || pace < from || (dark && night > .5) ? 0 : 1 }

// Plays one song at a time. Its instruments come in and go with the mood; nothing is ever cut.
export function createPlayer(context: BaseAudioContext, out: AudioNode) {
  const mix = context.createGain(), veil = context.createBiquadFilter(), press = context.createDynamicsCompressor(), band = createBand(context, mix)
  veil.type = 'lowpass'
  veil.frequency.value = 14000
  veil.Q.value = .4
  press.threshold.value = -16
  press.ratio.value = 3
  press.attack.value = .01
  press.release.value = .2
  mix.connect(veil).connect(press).connect(out)
  let mood: Mood = { pace: 0, orders: 0, night: 0 }
  let now: { song: Song, stage: GainNode, layers: readonly GainNode[], start: number, bar: number, last: number, luck: () => number } | undefined

  function stop(seconds = 2.5) {
    if (!now) return
    const { stage, layers } = now, t = context.currentTime
    stage.gain.cancelScheduledValues(t)
    stage.gain.setTargetAtTime(0, t, seconds / 4)
    now = undefined
    // What is already in the air rings out before the channels go.
    const wait = context.createConstantSource()
    wait.onended = () => { stage.disconnect(); for (const o of layers) o.disconnect() }
    wait.start(t)
    wait.stop(t + seconds + 2)
  }
  function start(id: SongId, delay = .15) {
    const song = songs.find(o => o.id === id)!
    stop()
    const stage = context.createGain()
    stage.gain.value = song.level
    stage.connect(mix)
    const layers = song.layers.map(({ pan }, i) => {
      const g = context.createGain(), side = context.createStereoPanner(), send = context.createGain()
      g.gain.value = joins(song, i, mood)
      side.pan.value = pan
      send.gain.value = .3
      g.connect(side).connect(stage)
      side.connect(send).connect(band.room)
      return g
    })
    now = { song, stage, layers, start: context.currentTime + delay, bar: 0, last: Infinity, luck: seeded(song.tempo * 31) }
  }
  // Once the phrase it is in is over, one more bar brings it home: the first of the tune.
  function finish(phrase = 8) { if (now && now.last === Infinity) now.last = Math.max(phrase, Math.ceil(now.bar / phrase) * phrase) }
  // Writes the bars that begin before `until`, by default a little ahead of the clock.
  function feed(until = context.currentTime + .6) {
    if (!now) return
    const { song, layers, luck } = now, beat = 60 / song.tempo, long = beat * song.beats
    // After a pause of the page it goes on from here, without playing all it missed.
    const behind = Math.floor((context.currentTime - now.start - now.bar * long) / long)
    if (behind > 0) now.bar += behind
    if (now.bar > now.last) {
      if (context.currentTime > now.start + (now.last + 1) * long) stop()
      return
    }
    for (; now.start + now.bar * long < until && now.bar <= now.last; now.bar++) {
      const from = now.start + now.bar * long
      if (from < context.currentTime) continue
      if (now.bar === now.last) {
        now.stage.gain.setValueAtTime(song.level, from + beat)
        now.stage.gain.linearRampToValueAtTime(0, from + long)
      }
      song.play({ n: now.bar === now.last ? 0 : now.bar % 16, pass: Math.floor(now.bar / 16), beat, band, to: layers, at: b => Math.max(from, from + b * beat + (luck() - .5) * .012), loose: by => 1 - by + 2 * by * luck() })
    }
  }
  function follow(next: Mood) {
    mood = next
    const t = context.currentTime
    now?.layers.forEach((g, i) => g.gain.setTargetAtTime(joins(now!.song, i, mood), t, .7))
    veil.frequency.setTargetAtTime(14000 - 11000 * mood.night, t, .7)
  }
  return { start, stop, finish, feed, follow, get ending() { return !!now && now.last < Infinity }, get playing() { return now?.song.id }, get bar() { return now?.bar ?? 0 }, get layers() { return now?.layers ?? [] } }
}
export type Player = ReturnType<typeof createPlayer>
