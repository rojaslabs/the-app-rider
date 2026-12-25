import { expect, it, vi } from 'vitest'
import { hear } from './places'
import { hertz, perform, type Tune } from './tune'
import type { Voices } from './voices'

const reach = { full: 6, far: 60 }, ear = { x: 0, z: 0, yaw: 0 }

it('gets quieter with every metre until nothing is left', () => {
  const loud = [0, 6, 15, 30, 45, 59, 60, 200].map(z => hear(ear, { x: 0, z }, reach).gain)
  expect(loud[0]).toBe(1)
  expect(loud[1]).toBe(1)
  for (let i = 2; i < loud.length; i++) expect(loud[i]!).toBeLessThanOrEqual(loud[i - 1]!)
  expect(loud[4]).toBeGreaterThan(0)
  expect(loud.slice(6)).toEqual([0, 0])
})

it('comes from the side where it is, whichever way one looks', () => {
  expect(hear(ear, { x: 20, z: 0 }, reach).side).toBeGreaterThan(.7)
  expect(hear(ear, { x: -20, z: 0 }, reach).side).toBeLessThan(-.7)
  expect(hear(ear, { x: 0, z: -20 }, reach).side).toBeCloseTo(0, 5)
  // Looking south, what lies east is on the left.
  expect(hear({ ...ear, yaw: Math.PI }, { x: 20, z: 0 }, reach).side).toBeLessThan(-.7)
  // Riding past does not throw it from one ear to the other.
  expect(Math.abs(hear(ear, { x: .5, z: 0 }, reach).side)).toBeLessThan(.05)
})

it.each([20, 60, 144])('plays every note of a tune once and on time at %d frames per second', fps => {
  const play = vi.fn(), tune: Tune = { tempo: 120, beats: 4, parts: [{ play, notes: [[0, 0, 1], [1, 3, .5, .4], [2.5, 12, 1]] }] }
  const next = perform(tune, {} as Voices), times: number[] = []
  let now = 0
  play.mockImplementation((_v, _hz, _s, _l, delay: number) => times.push(now + delay))
  for (let i = 0; i < 5.7 * fps; i++) { now = i / fps; next(now) }
  const wanted = [0, 1, 2].flatMap(round => [0, .5, 1.25].map(at => round * 2 + at)).filter(at => at < 6)
  expect(times).toHaveLength(wanted.length)
  times.forEach((at, i) => expect(at).toBeCloseTo(wanted[i]!, 5))
  expect(play.mock.calls[2]![1]).toBeCloseTo(880, 5)
  expect(hertz(-12)).toBeCloseTo(220, 5)
})

it('picks a tune up where it would be, after a while without hearing it', () => {
  const play = vi.fn(), next = perform({ tempo: 60, beats: 8, parts: [{ play, notes: [[0, 0, 1], [4, 5, 1]] }] }, {} as Voices)
  next(0)
  expect(play).toHaveBeenCalledTimes(1)
  next(27.9)
  // It missed three rounds and starts none of them late.
  expect(play).toHaveBeenCalledTimes(2)
  expect(play.mock.calls[1]![1]).toBeCloseTo(hertz(5), 5)
})
