import { expect, it, vi } from 'vitest'
import { model, type Look } from '../core/people/figure'
import { createGathering, type Guest } from './gathering'
import { movers } from './terrain'

const look: Look = { skin: '#e2ab86', top: ['tee', '#2f6f7d'], bottom: ['trousers', '#3a4658'] }
// Forty metres along a straight line, there an hour before sunset and gone at midnight.
const guest: Guest = { look, act: 'listen', way: [{ x: 40, z: 0 }, { x: 0, z: 0 }], yaw: 0, come: 5, go: 12 }
const dt = .05
function stage(order?: Parameters<typeof createGathering>[3]) {
  const people = createGathering([guest], { beat: 0, open: 0 }, () => 0, order)
  let seconds = 0
  // `age` counts from when somebody sees them come.
  const step = (rider: { x: number, z: number }, age = Infinity, hour = 20) => { people.update({ seconds: seconds += dt, age, hour, rider }) }
  return { people, step, at: () => people.person(0)!.root.position }
}

it('stays in place when a bicycle goes by, and is somebody to brake for', () => {
  const { people, step, at } = stage(), before = movers.length
  for (let i = 0; i < 40; i++) step({ x: 0, z: 30 })
  expect(people.there(0)).toBe(true)
  expect(movers.slice(before)).toMatchObject([{ x: 0, z: 0, alive: true }])
  for (let z = 6; z > -6; z -= 5 * dt) {
    step({ x: .4, z })
    expect(Math.hypot(at().x, at().z)).toBeLessThan(.01)
  }
  people.clear()
  expect(movers).toHaveLength(before)
})

it('waits on the way while a bicycle passes, walks around one that stands there, and arrives', () => {
  const coming = createGathering([{ ...guest, lead: 20 }], { beat: 0, open: 0 }, () => 0)
  let seconds = 0, age = 0
  const go = (rider: { x: number, z: number }) => { coming.update({ seconds: seconds += dt, age: age += dt, hour: 20, rider }); return coming.person(0)!.root.position }
  for (let i = 0; i < 60; i++) go({ x: 0, z: 40 })
  const { x } = go({ x: 0, z: 40 })
  expect(x).toBeGreaterThan(8)
  // Riding in circles around them: they do not take a step, neither forward nor aside.
  for (let i = 0; i < 40; i++) go({ x: x + 1.2 * Math.sin(i * .2), z: 1.2 * Math.cos(i * .2) })
  const stopped = coming.person(0)!.root.position.clone()
  for (let i = 40; i < 60; i++) go({ x: x + 1.2 * Math.sin(i * .2), z: 1.2 * Math.cos(i * .2) })
  expect(stopped.distanceTo(coming.person(0)!.root.position)).toBeLessThan(.02)
  expect(Math.abs(stopped.z)).toBeLessThan(.01)
  // A parked one is walked around, without going through it.
  const parked = { x: 5, z: .1 }
  let close = Infinity, last = stopped.clone(), fastest = 0
  for (let i = 0; i < 600 && !coming.there(0); i++) {
    const p = go(parked)
    close = Math.min(close, Math.hypot(p.x - parked.x, p.z - parked.z))
    fastest = Math.max(fastest, p.distanceTo(last) / dt)
    last = p.clone()
  }
  expect(coming.there(0)).toBe(true)
  expect(close).toBeGreaterThan(.6)
  expect(fastest).toBeLessThan(3)
  coming.clear()
})

it('gets people modelled elsewhere, and forgets those who arrive too late', async () => {
  const figure = model(look), dispose = vi.spyOn(figure.geometry, 'dispose'), order = vi.fn(() => Promise.resolve(figure)), { people, step } = stage(order)
  step({ x: 0, z: 30 })
  step({ x: 0, z: 30 })
  expect(order).toHaveBeenCalledTimes(1)
  expect(people.person(0)).toBeUndefined()
  people.clear()
  await Promise.resolve()
  expect(people.person(0)).toBeUndefined()
  expect(dispose).toHaveBeenCalled()
  for (let i = 0; i < 10; i++) step({ x: 0, z: 30 })
  await Promise.resolve()
  expect(people.person(0)).toBeDefined()
  people.clear()
})
