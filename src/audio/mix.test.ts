import { expect, it } from 'vitest'
import { floorSounds, rolling, type FloorKey } from './floors'
import { driveMix } from './mix'

const push = { effort: .8, braking: false }

it('contrasts gravel and grass while rolling', () => {
  // The brightest band that carries weight tells one floor from another.
  const roll = (key: FloorKey, speed = 2) => rolling(floorSounds[key], speed).bands[0]!
  const street = roll('asphalt'), grass = roll('grass'), gravel = roll('gravel')
  expect(grass.hz).toBeGreaterThan(street.hz)
  expect(gravel.hz).toBeGreaterThan(grass.hz * 1.5)
  expect(gravel.gain).toBeGreaterThan(grass.gain)
  expect(roll('grass', 0).gain).toBe(0)
})

it('leaves the ground out of the bicycle itself', () => {
  const pedal = { effort: .5, braking: false }
  expect(driveMix(2, { ...pedal, surface: 'offroad' })).toEqual(driveMix(2, { ...pedal, surface: 'street' }))
})

it('softens the bike when coasting and silences drive sounds on pause', () => {
  const bike = driveMix(4, push)
  expect(bike.wheel).toBeGreaterThan(driveMix(4).wheel)
  expect(driveMix(4, { ...push, braking: true }).wheel).toBe(0)
  expect(driveMix(0).wheel).toBe(0)
})

it('hushes the wind behind something tall', () => {
  expect(driveMix(9, { ...push, draft: 1 }).wind).toBeLessThan(.5 * driveMix(9, push).wind)
  expect(driveMix(9, { ...push, draft: .5 }).wind).toBeLessThan(driveMix(9, push).wind)
})
