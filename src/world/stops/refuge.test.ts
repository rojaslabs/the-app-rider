import { expect, it } from 'vitest'
import type { Draw } from '../carpentry'
import { wildStops } from './wild'

it('rests both snow sheets on the refuge roof and closes the ridge', () => {
  const sheets: Parameters<Draw>[] = []
  const refuge = wildStops.find(s => s.x === -335 && s.z === 778)!
  refuge.near((x, z) => (...args) => {
    if (x === -328.5 && z === 778 && args[5] > 5.5) sheets.push(args)
  })
  const snow = sheets.filter(s => s[1] === '#f1f6fa')
  expect(snow).toHaveLength(2)
  for (const side of [-1, 1]) {
    const panel = sheets.find(s => s[1] === '#2f5f68' && Math.sign(s[4]) === side)!
    const cap = snow.find(s => Math.sign(s[4]) === side)!
    const pitch = Math.abs(panel[9]!)
    expect(cap[9]).toBe(panel[9])
    const separation = (cap[3] - panel[3]) * Math.cos(pitch) + side * (cap[4] - panel[4]) * Math.sin(pitch)
    expect(separation).toBeGreaterThan(panel[6] / 2)
    expect(separation).toBeLessThan((panel[6] + cap[6]) / 2)
    const inner = Math.abs(cap[4]) - cap[7] / 2 * Math.cos(pitch) + cap[6] / 2 * Math.sin(pitch)
    expect(inner).toBeLessThan(0)
  }
})
