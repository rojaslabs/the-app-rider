import { expect, it } from 'vitest'
import { floorKeys, floorSounds, keyOf, rolling, type FloorKey } from './floors'
import { createSteps, wheelbase } from './ground'
import { crackle } from './noise'

const even = () => .5
// Rides `metres` at a speed and a frame rate, and tells where every knock fell.
function ride(key: FloorKey, metres: number, speed: number, fps: number, random = even) {
  const at: number[] = []
  let travelled = 0, before = 0
  const step = createSteps((_, share) => { at.push(before + share * (travelled - before)) }, random)
  step(key, 0)
  for (let i = 1; travelled < metres; i++) {
    before = travelled
    travelled = Math.min(metres, i * speed / fps)
    step(key, travelled)
  }
  return at
}

it('covers every floor, with a sound for each crop', () => {
  expect(floorKeys).toHaveLength(15)
  expect(keyOf({ floor: 'crop', crop: 'vine' })).toBe('crop:vine')
  expect(keyOf({ floor: 'bridge' })).toBe('bridge')
})

it.each([2, 5, 10])('taps every board once at %i m/s, whatever the frame rate', speed => {
  // Halfway through a board, so that rounding cannot add or remove one.
  const rides = [20, 60, 120].map(fps => ride('wood', 40.1, speed, fps))
  for (const at of rides) {
    expect(at).toHaveLength(80)
    at.forEach((metre, i) => { expect(metre).toBeCloseTo(.25 + i * .5, 5) })
  }
})

it.each(['paving', 'stone', 'forest', 'crop:sunflower'] as const)('counts the same on %s at 20, 60 and 120 fps', key => {
  const [slow, normal, fast] = [20, 60, 120].map(fps => ride(key, 61.3, 6, fps).length)
  expect(slow).toBeGreaterThan(5)
  expect([normal, fast]).toEqual([slow, slow])
})

it.each([[2, 20], [5, 60], [10, 120], [10, 20]])('lets the rear wheel knock on every board after the front one, at %i m/s and %i fps', (speed, fps) => {
  const at = { front: [] as number[], rear: [] as number[] }
  let travelled = 0, before = 0
  const step = createSteps((_, share, _leafy, wheel) => { at[wheel!].push(before + share * (travelled - before)) }, even, wheelbase)
  step('wood', 0)
  for (let i = 1; travelled < 40.1; i++) { before = travelled; travelled = Math.min(40.1, i * speed / fps); step('wood', travelled) }
  // Off the pier, the rear wheel still has the last boards to go.
  before = travelled
  step('trail', travelled += .4)
  before = travelled
  step('trail', travelled += .8)
  expect(at.front).toHaveLength(80)
  expect(at.rear).toHaveLength(80)
  at.rear.forEach((metre, i) => { expect(metre - at.front[i]!).toBeCloseTo(wheelbase, 5) })
})

it('forgets the joints between both wheels after a jump to somewhere else', () => {
  const heard: (string | undefined)[] = [], step = createSteps((_, _share, _leafy, wheel) => heard.push(wheel), even, wheelbase)
  step('wood', 0)
  step('wood', .3)
  expect(heard).toEqual(['front'])
  step('asphalt', 300)
  step('asphalt', 302)
  expect(heard).toEqual(['front'])
})

it('hears nothing while standing, nor after a jump to somewhere else', () => {
  const heard: number[] = [], step = createSteps((_, share) => heard.push(share), even)
  step('wood', 0)
  for (let i = 0; i < 100; i++) step('wood', 0)
  step('wood', 400)
  expect(heard).toEqual([])
  step('wood', 400.3)
  expect(heard).toHaveLength(1)
})

it('is silent when stopped and grows with speed on every floor', () => {
  for (const key of floorKeys) {
    const loud = (speed: number) => rolling(floorSounds[key], speed).bands.reduce((sum, o) => sum + o.gain, 0)
    expect(loud(0)).toBe(0)
    expect(rolling(floorSounds[key], 0).knock).toBe(0)
    expect(loud(5)).toBeGreaterThan(loud(2) * 1.2)
    expect(loud(10)).toBeGreaterThan(loud(5) * 1.05)
  }
})

it('no two floors roll alike at the same speed', () => {
  const heard = floorKeys.map(key => JSON.stringify(rolling(floorSounds[key], 5)))
  expect(new Set(heard).size).toBe(floorKeys.length)
})

it('turns gravel up in a bend, and water with its depth', () => {
  const loud = (key: FloorKey, more: object) => rolling(floorSounds[key], 5, more).bands[0]!.gain
  expect(loud('gravel', { corner: 1 })).toBeGreaterThan(loud('gravel', {}) * 1.5)
  expect(loud('asphalt', { corner: 1 })).toBe(loud('asphalt', {}))
  expect(loud('water', { depth: .35 })).toBeGreaterThan(loud('water', { depth: .08 }) * 1.8)
})

it('adds water to a wet floor and silences dust and dry leaves', () => {
  for (const key of floorKeys) expect(rolling(floorSounds[key], 5).hiss.gain).toBe(0)
  const dry = rolling(floorSounds.forest, 5), wet = rolling(floorSounds.forest, 5, { wet: 1 })
  expect(wet.hiss.gain).toBeGreaterThan(0)
  expect(wet.bands[0]!.gain).toBeLessThan(dry.bands[0]!.gain * .5)
  expect(wet.leaves).toBeLessThan(.5)
  // The hum below the leaves stays.
  expect(wet.bands[1]!.gain).toBe(dry.bands[1]!.gain)
  expect(rolling(floorSounds.asphalt, 5, { wet: 1 }).bands).toEqual(rolling(floorSounds.asphalt, 5).bands)
})

it('keeps crackle noise peaks well below clipping and dirt trails unsaturated at riding speed', () => {
  for (const grain of [0, .4, .7, .9, 1]) {
    const samples = crackle(8192, 44100, grain)
    let peak = 0
    for (const s of samples) peak = Math.max(peak, Math.abs(s))
    expect(peak, `grain=${grain}`).toBeLessThan(.9)
  }
  for (const key of ['trail', 'gravel', 'forest'] as const) {
    const total = rolling(floorSounds[key], 8).bands.reduce((sum, b) => sum + b.gain, 0)
    expect(total, key).toBeLessThan(.42)
  }
})
