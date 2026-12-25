import { expect, it } from 'vitest'
import type { Figure } from '../core/people/figure'
import { model } from '../core/people/figure'
import { bodiesAt } from './bodies'
import { neighbours as looks } from './looks'
import { createNeighbours, spots } from './neighbours'
import { movers, terrain } from './terrain'

// Everybody wears the same figure here: modelling sixteen of them would take a while.
const figure = model(looks[2]!), tailor = { order: () => ({ then(done: (o: Figure) => void) { done({ geometry: figure.geometry.clone() }) } }) as unknown as Promise<Figure> }
const far = { x: 0, z: 2000, yaw: 0, speed: 0 }
const settle = (town: ReturnType<typeof createNeighbours>, rider: typeof far, hour = 12) => { for (let i = 0; i < 3; i++) town.update(.05, i * .05, rider, hour) }

it('gives each neighbour a place of their own, with room to stand and to walk', () => {
  expect(spots.map(o => o.look).sort((a, b) => a - b)).toEqual(looks.map((_, i) => i))
  for (const { look, at } of spots) for (const [i, [x, z]] of at.entries()) {
    const p = { x, z }, [nx, nz] = at[(i + 1) % at.length]!
    expect(terrain.resolve(p, p, .22).blocked, `${look}: ${x},${z}`).toBe(false)
    expect(bodiesAt(p).some(b => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w), Math.max(0, Math.abs(z - b.z) - b.d)) < b.r + .2), `${look}: ${x},${z}`).toBe(false)
    expect(terrain.wade?.(p) ?? 0, `${look}: ${x},${z}`).toBe(0)
    expect(terrain.surface?.(p), `${look}: ${x},${z}`).not.toBe('street')
    const { position } = terrain.resolve(p, { x: nx, z: nz }, .22)
    expect(Math.hypot(position.x - nx, position.z - nz), `${look}: from ${x},${z}`).toBeLessThan(.2)
  }
})

it('models them only when the rider comes near, and forgets them afterwards', () => {
  const before = movers.length, town = createNeighbours(terrain, tailor), spot = spots[0]!.at[0]!
  settle(town, far)
  expect(town.root.children).toHaveLength(0)
  settle(town, { ...far, x: spot[0] + 120, z: spot[1] })
  expect(town.root.children.length).toBeGreaterThan(0)
  expect(town.folk[spots.findIndex(o => o.look === spots[0]!.look)]).toBeDefined()
  settle(town, far)
  expect(town.root.children).toHaveLength(0)
  settle(town, { ...far, x: 10, z: 10 })
  expect(movers.length).toBeGreaterThan(before)
  town.dispose()
  expect(movers).toHaveLength(before)
})

it('has nobody come or go in front of the rider', () => {
  const town = createNeighbours(terrain, tailor), i = spots.findIndex(o => o.look === 7), [x, z] = spots[i]!.at[0]!
  const near = { x: x + 20, z, yaw: 0, speed: 0 }, away = { ...near, x: x + 60 }
  settle(town, near, 12)
  expect(town.folk[i]!.here).toBe(true)
  settle(town, near, 23)
  expect(town.folk[i]!.here).toBe(true)
  settle(town, away, 23)
  expect(town.folk[i]!.here).toBe(false)
  town.dispose()
})

it('waves to whoever passes by or rings the bell, looking at them', () => {
  const town = createNeighbours(terrain, tailor), i = spots.findIndex(o => o.look === 3), { x, z } = town.folk[i]!, rider = { x: x + 20, z, yaw: 0, speed: 4 }
  settle(town, rider)
  expect(town.folk[i]!.waving).toBe(false)
  town.update(.05, 1, rider, 12, true)
  for (let t = 1; t < 2; t += .05) town.update(.05, t, rider, 12)
  expect(town.folk[i]!.waving).toBe(true)
  expect(Math.cos(town.folk[i]!.yaw - Math.PI / 2)).toBeGreaterThan(.98)
  for (let t = 2; t < 6; t += .05) town.update(.05, t, rider, 12)
  expect(town.folk[i]!.waving).toBe(false)
  town.dispose()
})

it.each([20, 60, 120])('steps out of the way of a bicycle and goes back, at %i images per second', rate => {
  const town = createNeighbours(terrain, tailor), i = spots.findIndex(o => o.look === 7), { x, z } = town.folk[i]!, dt = 1 / rate
  // Along the open grass, straight towards them.
  const rider = { x: x + .2, z: z + 14, yaw: 0, speed: 7 }
  let closest = Infinity
  settle(town, rider)
  for (let t = 0; t < 4; t += dt) {
    rider.z -= rider.speed * dt
    town.update(dt, t, rider, 12)
    closest = Math.min(closest, Math.hypot(rider.x - town.folk[i]!.x, rider.z - town.folk[i]!.z))
  }
  expect(closest).toBeGreaterThan(.55)
  for (let t = 4; t < 16; t += dt) town.update(dt, t, rider, 12)
  expect(Math.hypot(town.folk[i]!.x - x, town.folk[i]!.z - z)).toBeLessThan(.2)
  town.dispose()
})
