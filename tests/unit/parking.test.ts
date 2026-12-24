import { expect, test } from 'vitest'
import { parkingPose } from '../../src/parking'
import { terrain } from '../../src/world/terrain'

test('una partida guardada en un lugar imposible sigue en la calle más cercana', () => {
  const trail = { x: 12, z: -9, speed: 4, yaw: .7 }
  expect(parkingPose(terrain, trail)).toEqual({ ...trail, speed: 0 })
  // Dentro de una casa de la villa.
  const parked = parkingPose(terrain, { x: -10, z: 6, speed: 0, yaw: 0 })
  expect(terrain.surface(parked)).toBe('street')
  expect(terrain.resolve(parked, { x: 0, z: -10 }, .45).blocked).toBe(false)
})
