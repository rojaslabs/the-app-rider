import { expect, it } from 'vitest'
import { chart } from './map'

it('projects north upward and rotates clockwise toward the east', () => {
  const map = chart([], [{x: 0, z: -24}])
  expect(map.marker({x:0, z:-24})).toBe('translate(100,31)')
  expect(map.player({x:0, z:24, yaw:Math.PI/2, speed:0})).toBe('translate(100,169) rotate(90)')
})

it('fits roads and distinguishes trails', () => {
  const points = [{x:-100,z:24}, {x:100,z:24}]
  const map = chart([{ points, surface:'trail', width:3 }], [])
  expect(map.svg).toContain('31,100 169,100')
  expect(map.svg).toContain('stroke-dasharray')
})
