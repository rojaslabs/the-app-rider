import { expect, it } from 'vitest'
import { floorSounds, rolling, type FloorKey } from './floors'
import { bikeMix } from './mix'

it('contrasts gravel and grass while rolling', () => {
  // The brightest band that carries weight tells one floor from another.
  const roll = (key: FloorKey, speed = 2) => rolling(floorSounds[key], speed).bands[0]!
  const street = roll('asphalt'), grass = roll('grass'), gravel = roll('gravel')
  expect(grass.hz).toBeGreaterThan(street.hz)
  expect(gravel.hz).toBeGreaterThan(grass.hz * 1.5)
  expect(gravel.gain).toBeGreaterThan(grass.gain)
  expect(roll('grass', 0).gain).toBe(0)
})

it('hears the chain while pedalling and the freewheel while coasting, never both', () => {
  const push = bikeMix({ speed: 4, effort: .8 }), coast = bikeMix({ speed: 4 }), brake = bikeMix({ speed: 4, effort: .8, braking: true })
  expect(push.wheel).toBeGreaterThan(0)
  expect(push.click).toBe(0)
  expect(coast.wheel).toBe(0)
  expect(coast.click).toBeGreaterThan(0)
  expect([brake.wheel, brake.click]).toEqual([0, 0])
  expect(brake.rub).toBeGreaterThan(0)
  expect([push.rub, coast.rub]).toEqual([0, 0])
  // Faster legs, faster links.
  expect(bikeMix({ speed: 7, effort: .8 }).rate).toBeGreaterThan(push.rate * 1.5)
})

it('is silent while standing', () => {
  const { wind, wheel, click, rub } = bikeMix({ speed: 0 })
  expect([wind, wheel, click, rub]).toEqual([0, 0, 0, 0])
})

it('lets the wind grow with speed and shift in a turn', () => {
  const [slow, normal, fast] = [3, 6, 10].map(speed => bikeMix({ speed }))
  expect(normal!.wind).toBeGreaterThan(slow!.wind * 2)
  expect(fast!.wind).toBeGreaterThan(normal!.wind * 2)
  const turning = bikeMix({ speed: 10, corner: 1 })
  expect(turning.wind).toBeGreaterThan(fast!.wind)
  expect(turning.air).toBeGreaterThan(fast!.air)
})

it('hushes the wind behind something tall', () => {
  const [open, half, full] = [0, .5, 1].map(draft => bikeMix({ speed: 9, draft }).wind)
  expect(full!).toBeLessThan(.5 * open!)
  expect(half!).toBeLessThan(open!)
})
