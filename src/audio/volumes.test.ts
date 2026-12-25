import { afterEach, expect, it, vi } from 'vitest'
import { createVolumes, loudness, usual } from './volumes'

afterEach(() => { vi.unstubAllGlobals() })
const shelf = (text?: string) => {
  const kept = new Map(text === undefined ? [] : [['app-rider-volumen', text]])
  return { kept, getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, value) } }
}

it('remembers every volume apart from the save', () => {
  const store = shelf(), first = createVolumes(store)
  expect(first.now).toEqual({ effects: usual, ambience: usual, music: usual })
  first.set('effects', .25)
  first.set('ambience', 0)
  expect([...store.kept.keys()]).toEqual(['app-rider-volumen'])
  expect(createVolumes(store).now).toEqual({ effects: .25, ambience: 0, music: usual })
})

it.each(['', '{', 'null', '7', '[]', '{"effects":"loud","ambience":null}', '{"effects":-1,"ambience":40}', '{"effects":1e999}'])('goes back to the usual ones with a damaged record: %s', text => {
  expect(createVolumes(shelf(text)).now).toEqual({ effects: usual, ambience: usual, music: usual })
})

it('keeps what is still good of a damaged record', () => {
  expect(createVolumes(shelf('{"effects":2,"ambience":0.4}')).now).toEqual({ effects: usual, ambience: .4, music: usual })
})

it('works for the session when storage fails, even when looking at it', () => {
  const blocked = () => { throw new Error('blocked') }, volumes = createVolumes({ getItem: blocked, setItem: blocked })
  volumes.set('effects', .1)
  expect(volumes.now.effects).toBe(.1)
  vi.stubGlobal('localStorage', undefined)
  expect(createVolumes().now.effects).toBe(usual)
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: blocked })
  try { expect(createVolumes().now.effects).toBe(usual) } finally { Reflect.deleteProperty(globalThis, 'localStorage') }
})

it('ignores what is not a volume, and changes nothing at the usual one', () => {
  const volumes = createVolumes(shelf())
  for (const value of [NaN, -.1, 1.2, Infinity]) volumes.set('ambience', value)
  expect(volumes.now.ambience).toBe(usual)
  expect(loudness(usual)).toBeCloseTo(1, 9)
  expect(loudness(0)).toBe(0)
  // At most twice the wave: 6 dB.
  expect(loudness(1)).toBeLessThan(2.1)
})
