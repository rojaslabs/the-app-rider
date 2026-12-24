import { expect, it } from 'vitest'
import { floorKeys, floorSounds, keyOf, rolling, type FloorKey } from './floors'
import { createSteps } from './ground'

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

it.each(['paving', 'bridge', 'stone', 'forest', 'crop:sunflower'] as const)('counts the same on %s at 20, 60 and 120 fps', key => {
  const [slow, normal, fast] = [20, 60, 120].map(fps => ride(key, 61.3, 6, fps).length)
  expect(slow).toBeGreaterThan(5)
  expect([normal, fast]).toEqual([slow, slow])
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
  expect(loud('gravel', { corner: 1 })).toBeGreaterThan(loud('gravel', {}) * 1.8)
  expect(loud('asphalt', { corner: 1 })).toBe(loud('asphalt', {}))
  expect(loud('water', { depth: .35 })).toBeGreaterThan(loud('water', { depth: .08 }) * 1.8)
})

it('adds water to a wet floor and silences dust and dry leaves', () => {
  for (const key of floorKeys) expect(rolling(floorSounds[key], 5).hiss.gain).toBe(0)
  const dry = rolling(floorSounds.forest, 5), wet = rolling(floorSounds.forest, 5, { wet: 1 })
  expect(wet.hiss.gain).toBeGreaterThan(0)
  expect(wet.bands[0]!.gain).toBeLessThan(dry.bands[0]!.gain * .35)
  expect(wet.leaves).toBeLessThan(.35)
  // The hum below the leaves stays.
  expect(wet.bands[1]!.gain).toBe(dry.bands[1]!.gain)
  expect(rolling(floorSounds.asphalt, 5, { wet: 1 }).bands).toEqual(rolling(floorSounds.asphalt, 5).bands)
})
