import { expect, it } from 'vitest'
import { driveMix } from './mix'

const push = { effort: .8, braking: false }

it('contrasts gravel and grass while rolling, retaining the asphalt fallback', () => {
  const roll = { effort: 0, braking: false }
  const street = driveMix(2, roll)
  const grass = driveMix(2, { ...roll, surface: 'offroad' })
  const gravel = driveMix(2, { ...roll, surface: 'trail' })
  expect(grass.band).toBeLessThan(street.band)
  expect(gravel.band).toBeGreaterThan(street.band)
  expect(gravel.wheel).toBeGreaterThan(street.wheel)
  expect(driveMix(0, { ...roll, surface: 'offroad' }).wheel).toBe(0)
  expect(driveMix(2, { ...roll, surface: 'street' })).toEqual(street)
})

it('softens the bike when coasting and silences drive sounds on pause', () => {
  const bike = driveMix(4, push)
  expect(bike.wheel).toBeGreaterThan(driveMix(4).wheel)
  expect(driveMix(4, { ...push, braking: true }).wheel).toBe(0)
  expect(driveMix(0).wheel).toBe(0)
})
