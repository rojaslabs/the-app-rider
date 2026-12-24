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

it('names regions, draws ponds and keeps pins apart from the drawing', () => {
  const map = chart([], [{ x: 500, z: 900 }], {
    regions: [{ name: 'Llano', x: 100, z: 100, label: { x: 72, z: 65 } }], sights: [{ id: 'mill', x: 0, z: 0 }],
    ponds: [[{ x: 0, z: 0 }, { x: 9, z: 0 }, { x: 9, z: 9 }]],
  })
  expect(map.svg).toContain(`class="region" transform="${map.marker({ x: 72, z: 65 })}"`)
  expect(map.svg).toContain('<polygon')
  expect(map.svg).toMatch(/data-sight="mill"[^>]*><g class="pin">/)
  expect(map.scale).toBeCloseTo(160 / 929)
})

it('keeps shortcuts out of sight until they open, without moving anything else', () => {
  const roads = [{ points: [{ x: 0, z: 0 }, { x: 50, z: 0 }], width: 9, surface: 'street' as const }]
  const road = { points: [{ x: 0, z: 0 }, { x: 0, z: 500 }], width: 3, surface: 'trail' as const }
  const plain = chart(roads, []), map = chart(roads, [], { shortcuts: [{ id: 'orchard', road }] })
  const lines = map.svg.match(/<polyline[^>]*data-shortcut="orchard"[^>]*>/g)!
  expect(lines).toHaveLength(3)
  for (const line of lines) expect(line).toContain('visibility="hidden"')
  expect(map.scale).toBe(plain.scale)
  expect(map.svg.replace(/<polyline[^>]*data-shortcut="orchard"[^>]*>/g, '')).toBe(plain.svg)
})
