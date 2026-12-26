import { expect, it } from 'vitest'
import { ambienceBiome, createAtmosphere } from './atmosphere'
import { eaglePeak, mysticLagoon } from './country'
import { skyAt } from './sky'

const flat = { height: () => 2 }

it('selects the right ambient particle biome for volcano, alpine summit, mystic forest, coast and meadow', () => {
  expect(ambienceBiome({ x: -190, z: 865 }, 14)).toBe('volcano')
  expect(ambienceBiome(eaglePeak, 145)).toBe('alpine')
  expect(ambienceBiome(mysticLagoon, 12)).toBe('mystic')
  expect(ambienceBiome({ x: 184, z: -250 }, 2.2)).toBe('coast')
  expect(ambienceBiome({ x: 80, z: 220 }, 10)).toBe('meadow')
})

it('animates motes around the rider and adapts visibility across time and weather', () => {
  const atmo = createAtmosphere(flat, 24, () => .5)
  atmo.update(.05, 1, { x: 80, z: 220, y: 10 }, skyAt(12, 'sunny'))
  expect(atmo.biome).toBe('meadow')
  expect(atmo.visible).toBe(true)

  // Bioluminescent forest spores remain visible at night in Bosque Misterioso.
  atmo.update(.05, 2, { x: mysticLagoon.x, z: mysticLagoon.z, y: 12 }, skyAt(23, 'sunny'))
  expect(atmo.biome).toBe('mystic')
  expect(atmo.visible).toBe(true)

  // Glowing volcanic embers remain visible even during night or rain.
  atmo.update(.05, 3, { x: -190, z: 865, y: 14 }, skyAt(23, 'rain'))
  expect(atmo.biome).toBe('volcano')
  expect(atmo.visible).toBe(true)

  atmo.dispose()
})
