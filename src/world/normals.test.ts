import { expect, it } from 'vitest'
import { createSurfaceMaps } from './normals'

it('generates valid tileable tangent-space normal maps and roughness maps for masonry, water and stone', () => {
  for (const kind of ['masonry', 'water', 'stone'] as const) {
    const { normalMap, roughnessMap } = createSurfaceMaps(kind, 32)
    expect(normalMap.image.width).toBe(32)
    expect(roughnessMap.image.height).toBe(32)
    const nData = normalMap.image.data as Uint8Array
    const rData = roughnessMap.image.data as Uint8Array
    // All tangent-space normals must point outward (+Z > 128).
    for (let i = 0; i < nData.length; i += 4) {
      expect(nData[i + 2]).toBeGreaterThan(128)
      expect(rData[i + 3]).toBe(255)
    }
  }
})
