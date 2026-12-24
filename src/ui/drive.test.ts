import { expect, it } from 'vitest'
import { terrainLabel } from './drive'
import { es } from './es'

it('reports signed hills and omits gentle slopes or missing feedback', () => {
  const roll = { effort: 0, braking: false }
  expect(terrainLabel()).toBe('')
  expect(terrainLabel({ ...roll, surface: 'street', grade: -.01 })).toBe(es.street)
  expect(terrainLabel({ ...roll, surface: 'trail', grade: .172 })).toBe(`${es.trail} ${es.climb} 17%`)
  expect(terrainLabel({ ...roll, surface: 'offroad', grade: -.2 })).toBe(`${es.offroad} ${es.descent} 20%`)
})
