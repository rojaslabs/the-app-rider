import { expect, it } from 'vitest'
import { driveMix } from './mix'

const push = { effort: .8, braking: false }

it('contrasts gravel and grass while rolling, retaining the asphalt fallback', () => {
  const roll = { effort: 0, braking: false }
  const street = driveMix('bike', 2, roll)
  const grass = driveMix('bike', 2, { ...roll, surface: 'offroad' })
  const gravel = driveMix('bike', 2, { ...roll, surface: 'trail' })
  expect(grass.band).toBeLessThan(street.band)
  expect(gravel.band).toBeGreaterThan(street.band)
  expect(gravel.wheel).toBeGreaterThan(street.wheel)
  expect(driveMix('bike', 0, { ...roll, surface: 'offroad' }).wheel).toBe(0)
  expect(driveMix('bike', 2, { ...roll, surface: 'street' })).toEqual(street)
})

it('lets the motor ease off at the same road speed', () => {
  const power = driveMix('motorbike', 6, push)
  const coast = driveMix('motorbike', 6)
  expect(power.engine).toBeGreaterThan(coast.engine)
  expect(power.pitch).toBeGreaterThan(coast.pitch)
  expect(power.pitch).toBeGreaterThan(driveMix('motorbike', 3, push).pitch)
  expect(power.wheel).toBe(0)
})

it('softens the bike when coasting and silences drive sounds on pause', () => {
  const bike = driveMix('bike', 4, push)
  expect(bike.engine).toBe(0)
  expect(bike.wheel).toBeGreaterThan(driveMix('bike', 4).wheel)
  expect(driveMix('bike', 4, { ...push, braking: true }).wheel).toBe(0)
  expect(driveMix('bike', 0).wheel).toBe(0)
  expect(driveMix('motorbike', 0).engine).toBe(0)
})
