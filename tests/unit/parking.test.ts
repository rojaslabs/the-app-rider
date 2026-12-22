import { expect, test } from 'vitest'
import { parkingPose } from '../../src/parking'
import { terrain } from '../../src/world/terrain'

test('el cambio a moto en el sendero deja el vehículo en una calle transitable', () => {
  const mid = { x: 12, z: -9, speed: 4, yaw: .7 }
  expect(parkingPose(terrain, 'bike', mid)).toEqual({ ...mid, speed: 0 })
  const parked = parkingPose(terrain, 'motorbike', mid)
  expect(parked).toEqual({ ...mid, x: 0, speed: 0 })
  expect(terrain.resolve(parked, { x: 0, z: -10 }, .45, 'motorbike').blocked).toBe(false)
})
