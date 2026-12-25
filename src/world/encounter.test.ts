import { Group, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { orders } from '../data'
import { bandstand, deck, spots, table } from './bandstand'
import { createEncounter } from './encounter'
import { places } from './places'
import { terrain } from './terrain'

const dt = 1 / 30
type Rider = { x: number, z: number, yaw: number, speed: number }
const person = (scene: ReturnType<typeof createEncounter>) => scene.root.children.find(node => node.children.some(part => part.name === 'person'))
function wait(scene: ReturnType<typeof createEncounter>, rider: Rider, seconds: number, from = 0) {
  for (let t = 0; t < seconds; t += dt) scene.update(dt, from + t, rider)
}

it('hands every order over in five seconds at most, wherever the rider stops within the circle', () => {
  for (const order of orders) {
    const { position, radius } = places.find(p => p.id === order.destinationId)!
    for (let i = 0; i < 9; i++) for (const view of [undefined, { from: { x: 0, y: 5, z: 30 }, at: { x: 0, y: 3, z: 0 } }]) {
      const a = i * .7, r = i ? radius - .1 : 0, rider = { x: position.x + r * Math.sin(a), z: position.z + r * Math.cos(a), yaw: i * 1.3, speed: 0 }
      const scene = createEncounter(terrain), load = new Group(), rack = new Vector3(rider.x - .7 * Math.sin(rider.yaw), terrain.height(rider) + .75, rider.z + .7 * Math.cos(rider.yaw))
      load.position.copy(rack)
      scene.expect(order.person, order.destinationId)
      wait(scene, rider, 4)
      expect(scene.person).toBe(order.person)
      // The bicycle stops well before whoever waits; here it may be put closer than it could get.
      const start = person(scene)!.position, apart = Math.hypot(start.x - rider.x, start.z - rider.z)
      expect(scene.begin(load, rider, { x: rider.x, z: rider.z + 5 }, 1.7, view)).toBe(true)
      let t = 0, taken = 0, reveals = 0, close = Infinity, jump = 0
      const before = load.position.clone(), now = new Vector3()
      while (scene.playing && t < 9) {
        const events = scene.update(dt, 4 + t, rider), who = person(scene)!
        t += dt
        if (events.taken) taken = t
        if (events.reveal) reveals++
        expect(scene.playing).toBe(!events.ended)
        close = Math.min(close, Math.hypot(who.position.x - rider.x, who.position.z - rider.z))
        if (scene.playing) {
          jump = Math.max(jump, load.getWorldPosition(now).distanceTo(before))
          before.copy(now)
          expect(scene.shot!.from.y).toBeGreaterThan(terrain.height(scene.shot!.from))
        }
      }
      const where = `${order.id} ${i}`
      expect(t, where).toBeLessThanOrEqual(5.05)
      expect(taken, where).toBeGreaterThan(0)
      expect(taken, where).toBeLessThan(1.8)
      expect(reveals, where).toBe(view ? 1 : 0)
      // Nobody walks through the bicycle, and the load is carried over rather than thrown.
      expect(close, where).toBeGreaterThan(Math.min(.7, apart - .01))
      expect(jump, where).toBeLessThan(.45)
      // It stays in their arms, except for the lamps, which by then stand along the lane.
      if (order.id === 'lamps') { expect(load.parent, where).toBeNull(); continue }
      let up = load.parent
      while (up && up !== person(scene)) up = up.parent
      expect(up, where).toBeTruthy()
    }
  }
})

it('can be cut short at any moment', () => {
  const rider = { x: 0, z: 6, yaw: 0, speed: 0 }
  for (const seconds of [0, .4, 1.6, 3.5]) {
    const scene = createEncounter(terrain), load = new Group()
    scene.expect('tomasa', 'bakery')
    scene.begin(load, rider, { x: 0, z: 11 }, 1.7)
    wait(scene, rider, seconds)
    scene.finish()
    expect(scene.playing).toBe(false)
    expect(scene.shot).toBeUndefined()
    expect(load.parent).toBeTruthy()
    scene.finish()
  }
})

it('comes out of the bakery when the rider is near, and goes back in with the load', () => {
  const scene = createEncounter(terrain), far = { x: 0, z: 46, yaw: 0, speed: 0 }, rider = { x: 0, z: 6, yaw: 0, speed: 0 }
  wait(scene, rider, 1)
  expect(person(scene)).toBeUndefined()
  scene.expect('tomasa', 'bakery')
  wait(scene, far, 1)
  expect(person(scene)!.visible).toBe(false)
  wait(scene, rider, 3, 1)
  const out = person(scene)!
  expect(out.visible).toBe(true)
  expect(out.position.x).toBeGreaterThan(-5.4)
  // Facing whoever arrives.
  expect(Math.sin(out.rotation.y)).toBeGreaterThan(.95)
  scene.begin(new Group(), rider, { x: 0, z: 11 }, 1.7)
  scene.expect()
  wait(scene, rider, 6, 4)
  expect(person(scene)).toBeDefined()
  wait(scene, { ...rider, z: -8 }, 14, 10)
  expect(person(scene)).toBeUndefined()
})

it('takes the cake up to the table by day, and to the stage in a blink when the music starts', () => {
  const rider = { x: 54, z: 335, yaw: -1.5, speed: 0 }, view = { from: { x: 50, y: 25, z: 331 }, at: { x: 44, y: 24, z: 334 } }
  const start = (hour: number) => {
    const scene = createEncounter(terrain), load = new Group()
    scene.expect('nilo', 'bandstand')
    for (let t = 0; t < 4; t += dt) scene.update(dt, t, rider, hour)
    scene.begin(load, rider, { x: 60, z: 335 }, 1.7, view)
    const go = (seconds: number, now = hour) => { let fastest = 0; for (let t = 0; t < seconds; t += dt) { const before = person(scene)?.position.clone(); scene.update(dt, 10 + t, rider, now); const after = person(scene)?.position; if (before && after) fastest = Math.max(fastest, Math.hypot(before.x - after.x, before.z - after.z) / dt) } return fastest }
    const served = () => Math.hypot(load.getWorldPosition(new Vector3()).x - table.x, load.getWorldPosition(new Vector3()).z - table.z) < .05
    return { scene, load, go, served }
  }
  const day = start(12)
  day.go(5.1)
  expect(day.scene.playing).toBe(false)
  expect(day.served()).toBe(false)
  expect(day.go(16)).toBeLessThan(2)
  expect(day.served()).toBe(true)
  const top = terrain.height(bandstand) + deck
  expect(day.load.getWorldPosition(new Vector3()).y).toBeCloseTo(top + table.up, 2)
  expect(person(day.scene)!.position.distanceTo(new Vector3(spots.bass.x, top, spots.bass.z))).toBeLessThan(.2)
  // He is there for the concert: from then on he is one of the three.
  day.go(3)
  expect(day.scene.person).toBe('nilo')
  day.go(.2, 18.1)
  expect(day.scene.person).toBeUndefined()
  expect(day.served()).toBe(true)

  const evening = start(19)
  evening.go(3.3)
  expect(evening.scene.person).toBe('nilo')
  evening.go(.4)
  expect(evening.scene.playing).toBe(true)
  expect(evening.scene.person).toBeUndefined()
  expect(evening.served()).toBe(true)
  // His words come from where he is now.
  expect(Math.hypot(evening.scene.mouth.x - spots.bass.x, evening.scene.mouth.z - spots.bass.z)).toBeLessThan(.2)
  evening.go(3)
  expect(evening.scene.playing).toBe(false)
  expect(person(evening.scene)).toBeUndefined()
  // The table is cleared once nobody is looking.
  evening.scene.update(dt, 20, { ...rider, x: 190 }, 19)
  expect(evening.load.parent).toBeNull()
})

it('is only drawn near the rider', () => {
  const scene = createEncounter(terrain)
  scene.expect('nilo', 'bandstand')
  wait(scene, { x: 0, z: 24, yaw: 0, speed: 0 }, .2)
  expect(scene.root.children).toHaveLength(0)
  wait(scene, { x: 90, z: 334, yaw: 0, speed: 0 }, .2)
  expect(scene.root.children).toHaveLength(1)
  wait(scene, { x: 190, z: 334, yaw: 0, speed: 0 }, .2)
  expect(scene.root.children).toHaveLength(0)
})
