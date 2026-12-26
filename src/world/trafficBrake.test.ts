import { expect, it } from 'vitest'
import { movers, terrain } from './terrain'

it('warns about traffic on the riding line and lets a departing car clear it', () => {
  const car = { x: 0, z: 24, r: .95, velocity: { x: 0, z: 0 } }
  movers.push(car)
  try {
    const see = () => terrain.ahead!({ x: 0, z: 30 }, 0, 0, 7)
    expect(see()?.alive).toBe(true)
    const stopped = see()!.distance
    car.velocity.z = 6
    expect(see()!.distance).toBeLessThan(stopped)
    car.velocity.z = -10
    expect(see()).toBeUndefined()
    car.x = 2
    car.velocity.z = 0
    expect(see()).toBeUndefined()
  } finally { movers.splice(movers.indexOf(car), 1) }
})

it('warns before reaching the front of a parked car', () => {
  expect(terrain.ahead!({ x: 10.4, z: 42 }, 0, 0, 7)?.alive).toBe(true)
})
