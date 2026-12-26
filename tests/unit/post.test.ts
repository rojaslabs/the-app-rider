import { ShaderChunk } from 'three'
import { expect, it } from 'vitest'
import { bloomParams, installAtmosphericFog } from '../../src/post'
import { skyAt } from '../../src/world/sky'

it('installs directional atmospheric height fog into Three.js shader chunks idempotently', () => {
  installAtmosphericFog()
  const once = ShaderChunk.fog_fragment
  installAtmosphericFog()
  expect(ShaderChunk.fog_fragment).toBe(once)
  expect(ShaderChunk.fog_vertex).toContain('vFogWorldY')
  expect(ShaderChunk.fog_fragment).toContain('directionalLights')
  expect(ShaderChunk.fog_fragment).toContain('heightThin')
})

it('tunes bloom gently by day, warmly at sunset, and stronger for night lanterns', () => {
  const noon = bloomParams(skyAt(12.5, 'sunny'))
  const sunset = bloomParams(skyAt(18.9, 'sunny'))
  const night = bloomParams(skyAt(23, 'sunny'))
  const rain = bloomParams(skyAt(12.5, 'rain'))

  expect(noon.threshold).toBeGreaterThan(.95)
  expect(noon.strength).toBeLessThan(.25)
  expect(sunset.strength).toBeGreaterThan(noon.strength)
  expect(night.strength).toBeGreaterThan(sunset.strength)
  expect(night.threshold).toBeLessThan(noon.threshold)
  expect(rain.radius).toBeGreaterThan(noon.radius)
})
