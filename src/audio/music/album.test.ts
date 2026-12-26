import { afterEach, expect, it, vi } from 'vitest'
import { createAlbum, recordingFor } from './album'
import { songFor, type Scene } from './director'

const day: Scene = { hour: 10, night: 0, rain: 0, speed: 4, orders: 0, party: 500 }
afterEach(() => vi.unstubAllGlobals())

it('chooses folk in daylight, lo-fi in rain and at dusk, and orchestra in the hills and woods', () => {
  const here = (patch: Partial<Scene>) => recordingFor(songFor({ ...day, ...patch }))
  expect(here({})).toBe('folk')
  expect(here({ hour: 15 })).toBe('folk')
  expect(here({ hour: 18 })).toBe('rain')
  expect(here({ hour: 1 })).toBe('rain')
  expect(here({ forest: true })).toBe('summit')
  expect(here({ altitude: 55 })).toBe('summit')
  expect(here({ altitude: 55, rain: .8 })).toBe('rain')
  expect(recordingFor(songFor({ ...day, altitude: 40 }, 'waltz'))).toBe('summit')
})

function setup() {
  const pause = vi.fn(), target = vi.fn()
  class Clip {
    constructor(readonly src: string) { clips.push(this) }
    pause = pause
    load = vi.fn()
    removeAttribute = vi.fn()
    play = vi.fn(async () => {})
    onerror?: () => void
    duration = 120
    currentTime = 0
  }
  const clips: Clip[] = []
  vi.stubGlobal('Audio', Clip)
  vi.stubGlobal('document', { baseURI: 'https://example.org/rider/' })
  const gain = { connect: vi.fn(), disconnect: vi.fn(), gain: { value: 0, setTargetAtTime: target } }
  const context = { currentTime: 0, createGain: () => gain, createMediaElementSource: () => ({ connect: () => gain, disconnect: vi.fn() }) }
  const band = { start: vi.fn(), finish: vi.fn(), follow: vi.fn(), feed: vi.fn(), playing: undefined, ending: false }
  const album = createAlbum(context as unknown as AudioContext, {} as AudioNode, band)
  return { album, clips, band, context, pause, target }
}

it('streams on demand, follows pace, fades and releases before an alternate arrangement', () => {
  const { album, clips, band, context, pause, target } = setup()
  expect(clips).toHaveLength(0)
  album.start('return')
  expect(clips[0]!.src).toBe('https://example.org/rider/music/folk.mp3')
  album.follow({ pace: 1, night: 0, orders: 0 })
  expect(target.mock.calls[1]![0]).toBeGreaterThan(target.mock.calls[0]![0])
  album.finish()
  expect(album.ending).toBe(true)
  context.currentTime = 11
  album.feed()
  expect(pause).toHaveBeenCalledOnce()
  expect(album.playing).toBeUndefined()
  album.start('bossa')
  expect(band.start).toHaveBeenCalledOnce()
  expect(clips).toHaveLength(1)
})

it('recovers missing files and stops playback on disposal', () => {
  const { album, clips, band, pause } = setup()
  album.start('rain')
  clips[0]!.onerror!()
  expect(band.start).toHaveBeenCalledWith('rain')
  album.start('waltz')
  album.dispose()
  expect(pause).toHaveBeenCalledTimes(2)
  expect(album.playing).toBeUndefined()
})
