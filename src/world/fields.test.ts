import { expect, it } from 'vitest'
import { barriers } from './barriers'
import { farmland, fields } from './fields'
import { sites } from './sites'

it('leaves every building of the country its own yard, free of crops', () => {
  for (const f of [...fields, ...farmland]) for (const site of sites) {
    // A wall between two fields does belong at their edge.
    if (barriers.includes(site)) continue
    const gap = Math.hypot(Math.max(0, Math.abs(site.x - f.x) - f.w), Math.max(0, Math.abs(site.z - f.z) - f.d))
    if (gap < site.room) for (const b of site.bodies)
      expect(Math.abs(b.x - f.x) < f.w + b.w + b.r + 3 && Math.abs(b.z - f.z) < f.d + b.d + b.r + 3, `${f.crop} ${f.x},${f.z} and ${site.x},${site.z}`).toBe(false)
  }
})

it('keeps the vines away from the door of the winery', () => {
  for (const [x, z] of [[261, 404], [256, 404], [252, 404], [259, 397], [258.8, 408.4]] as const)
    expect(farmland.some(f => Math.abs(x - f.x) < f.w + 2 && Math.abs(z - f.z) < f.d + 2)).toBe(false)
})
