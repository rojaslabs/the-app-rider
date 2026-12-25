import { expect, it } from 'vitest'
import { cargoList } from '../data/cargo'
import { createClicks, createSqueal, createStrain } from './bike'
import { loadSounds } from './loads'

const paces = [20, 60, 120]

it('clicks the same number of times over the same metres, whatever the frame rate', () => {
  const heard = paces.map(fps => {
    let clicks = 0
    const roll = createClicks(share => { expect(share).toBeGreaterThanOrEqual(-1e-9); expect(share).toBeLessThanOrEqual(1); clicks++ })
    for (let i = 0; i < 4 * fps; i++) roll(6 / fps)
    roll(0)
    return clicks
  })
  expect(heard[0]).toBeGreaterThan(80)
  for (const clicks of heard) expect(Math.abs(clicks - heard[0]!)).toBeLessThanOrEqual(1)
})

// Ten strokes of .4 s, as the pedals report them.
function climb(fps: number, grade: number, strength = 1) {
  const forces: number[] = [], strain = createStrain(force => forces.push(force), () => 0)
  for (let i = 0; i < 4 * fps; i++) strain(strength * (.56 + .44 * Math.sin(Math.PI * (i / fps / .4 % 1))), grade)
  return forces
}
it('creaks once per stroke on a steep climb and never on the flat', () => {
  for (const fps of paces) {
    expect(climb(fps, 0)).toHaveLength(0)
    expect(climb(fps, -.1)).toHaveLength(0)
    expect(climb(fps, .1).length, `${fps} fps`).toBeGreaterThanOrEqual(9)
    expect(climb(fps, .1).length, `${fps} fps`).toBeLessThanOrEqual(10)
  }
  expect(climb(60, .12)[0]).toBeGreaterThan(climb(60, .07)[0]!)
  // A light touch does not bend anything.
  expect(climb(60, .1, .4)).toHaveLength(0)
})

it('squeals only on wet rims grabbed at speed, once each time', () => {
  const brake = (speed: number, wet: number) => { const squeal = createSqueal(); return [false, true, true, true].map(held => squeal(1 / 60, held, speed, wet)) }
  expect(brake(8, 0)).toEqual([0, 0, 0, 0])
  expect(brake(3, 1)).toEqual([0, 0, 0, 0])
  const [before, first, ...after] = brake(8, 1)
  expect(before).toBe(0)
  expect(first).toBeGreaterThan(.5)
  expect(after).toEqual([0, 0])
  // Pumping the brakes does not turn it into a siren.
  const squeal = createSqueal()
  let cries = 0
  for (let i = 0; i < 60 * 5; i++) if (squeal(1 / 60, i % 20 < 10, 8, 1)) cries++
  expect(cries).toBeLessThanOrEqual(2)
})

it('gives every load a sound of its own', () => {
  expect(Object.keys(loadSounds).sort()).toEqual(cargoList.map(o => o.id).sort())
  expect(new Set(Object.values(loadSounds).map(o => JSON.stringify(o.jolt))).size).toBe(cargoList.length)
})
