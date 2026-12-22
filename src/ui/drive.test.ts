import { expect, it } from 'vitest'
import { driveLabel } from './drive'
import { es } from './es'

it('prompts for the selected vehicle and follows the drive stroke', () => {
  const effort = { effort: .6, braking: false }
  expect(driveLabel('bike', 0)).toBe(es.pedal)
  expect(driveLabel('motorbike', 0)).toBe(es.accelerate)
  expect(driveLabel('bike', 2, effort)).toBe(es.stroke)
  expect(driveLabel('motorbike', 2, effort)).toBe(es.power)
  expect(driveLabel('bike', 2, { ...effort, effort: 0 })).toBe(es.coast)
  expect(driveLabel('motorbike', 2, { ...effort, braking: true })).toBe(es.braking)
})
