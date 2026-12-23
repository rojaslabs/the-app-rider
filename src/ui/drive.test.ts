import { expect, it } from 'vitest'
import { driveLabel, terrainLabel } from './drive'
import { es } from './es'

it('reports signed hills and omits gentle slopes or missing feedback', () => {
  const roll = { effort: 0, braking: false }
  expect(terrainLabel()).toBe('')
  expect(terrainLabel({ ...roll, surface: 'street', grade: -.01 })).toBe(es.street)
  expect(terrainLabel({ ...roll, surface: 'trail', grade: .172 })).toBe(`${es.trail} ${es.climb} 17%`)
  expect(terrainLabel({ ...roll, surface: 'offroad', grade: -.2 })).toBe(`${es.offroad} ${es.descent} 20%`)
})

it('prompts for the selected vehicle and follows the drive stroke', () => {
  const effort = { effort: .6, braking: false }
  expect(driveLabel('bike', 0)).toBe(es.pedal)
  expect(driveLabel('motorbike', 0)).toBe(es.accelerate)
  expect(driveLabel('bike', 2, effort)).toBe(es.stroke)
  expect(driveLabel('motorbike', 2, effort)).toBe(es.power)
  expect(driveLabel('bike', 2, { ...effort, effort: 0 })).toBe(es.coast)
  expect(driveLabel('motorbike', 2, { ...effort, braking: true })).toBe(es.braking)
})
