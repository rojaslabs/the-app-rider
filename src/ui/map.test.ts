import { expect, it } from 'vitest'
import { chart } from './map'
import { reliefPixels } from './relief'

it('projects north upward and rotates clockwise toward the east', () => {
  const map = chart([], [{x: 0, z: -24}])
  expect(map.marker({x:-28, z:18})).toBe('translate(20,100)')
  expect(map.player({x:72, z:18, yaw:Math.PI/2, speed:0})).toBe('translate(180,100) rotate(90)')
})

it('fits roads and distinguishes trails', () => {
  const points = [{x:-100,z:24}, {x:100,z:24}]
  const map = chart([{ points, surface:'trail', width:3 }], [])
  expect(map.svg).toContain('20,104.8 180,104.8')
  expect(map.svg).toContain('stroke-dasharray')
})

it('shades the same elevation differently on opposite slopes', () => {
  const sample = (slope: number) => reliefPixels({height: p => 1 + slope * p.x}, {x: -.5, z: 0}, 128)[(64 * 128 + 64) * 4]!
  expect(sample(.15)).toBeGreaterThan(sample(0))
  expect(sample(-.15)).toBeLessThan(sample(0))
})
