import { PointLight, type InstancedMesh, type Object3D } from 'three'
import { expect, it } from 'vitest'
import { trio } from '../data/trio'
import { audience, elvira, listeners } from './audience'
import { bandstand } from './bandstand'
import { createChanges } from './changes'
import { clock } from './concert'
import { createPerson } from './folk'
import { lanterns } from './lampway'
import { createLighting } from './lighting'
import { places } from './places'
import { roadAt } from './roads'
import { movers, terrain } from './terrain'

const near = { x: 58, z: 335.4 }, before = ['rolls', 'flour', 'cake'], done = [...before, 'lamps'], beat = 60 / trio.tempo
type Changes = ReturnType<typeof createChanges>
let now = 0
function wait(changes: Changes, seconds: number, hour: number, { rider = near, out, dt = .1 }: { rider?: { x: number, z: number }, out?: string, dt?: number } = {}) {
  for (const end = now + seconds; now < end; now += dt) changes.update(now, rider, hour, out)
}
const crowd = (changes: Changes) => {
  const list: Object3D[] = []
  changes.root.traverseVisible(node => { if (node.name === 'person') list.push(node.parent!) })
  return list
}
// Without the ones of other changes.
const lamps = (changes: Changes) => changes.lamps.filter(({ power }) => power)
const apart = (a: { x: number, z: number }, b: { x: number, z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
const places9 = audience.map(({ way }) => way.at(-1)!)

it('stands along the lane without getting in the way', () => {
  const { position, radius } = places.find(({ id }) => id === 'bandstand')!
  for (const p of lanterns) {
    expect(apart(p, position)).toBeGreaterThan(radius + .3)
    expect(terrain.resolve(p, p, .3).blocked, `${p.x} ${p.z}`).toBe(false)
    const road = roadAt(p)
    if (road?.route.name === 'bandstand') expect(road.distance).toBeGreaterThan(road.route.width / 2 + .4)
  }
  // From the stage to the road there is always one within eight metres.
  for (let x = 82; x > 50; x -= 1) expect(Math.min(...lanterns.map(p => apart(p, { x, z: 336 })))).toBeLessThan(8)
})

it('is dark until the lamps arrive, and then they light up one by one', () => {
  const changes = createChanges(terrain), solid = movers.length
  changes.show(before)
  wait(changes, 1, 22)
  expect(lamps(changes)).toHaveLength(0)
  expect(movers.slice(solid).filter(({ r }) => r === .1)).toHaveLength(0)
  changes.show(done, true)
  let lit = 0
  for (let t = 0; t < 3; t += .1) {
    wait(changes, .05, 22, { dt: .1 })
    expect(lamps(changes).length).toBeGreaterThanOrEqual(lit)
    expect(lamps(changes).length - lit).toBeLessThanOrEqual(2)
    lit = lamps(changes).length
  }
  expect(lit).toBe(lanterns.length)
  // The lights know them by what they are, not by where.
  const [first] = lamps(changes)
  wait(changes, .3, 22)
  expect(lamps(changes)[0]).toBe(first)
  for (const lamp of lamps(changes)) expect(lamp.y).toBeGreaterThan(terrain.height(lamp) + 1.7)
  const iron = changes.root.getObjectByName('lanterns') as InstancedMesh
  expect(iron.count).toBe(lanterns.length)
  expect(movers.filter(({ r }) => r === .1)).toHaveLength(lanterns.length)
  wait(changes, .2, 22, { rider: { x: 0, z: -10 } })
  expect(movers).toHaveLength(solid)
  expect(lamps(changes)).toHaveLength(0)
})

it('never uses more lights than there are, and keeps one for the stage', () => {
  const stage = { ...bandstand, y: 25 }, changes = createChanges(terrain), lighting = createLighting([stage, { x: 56, y: 25, z: 338 }], { x: 500, y: 0, z: 500 })
  const lights = lighting.root.children.filter((node): node is PointLight => node instanceof PointLight), count = lights.length
  changes.show(done)
  wait(changes, .2, 22)
  for (const x of [54, 62, 70, 78]) {
    lighting.add(changes.lamps)
    for (let i = 0; i < 200; i++) lighting.update(.05, i * .05, 1, { x, z: 336, yaw: 0, speed: 0 }, 22)
    expect(lighting.root.children.filter(node => node instanceof PointLight)).toHaveLength(count)
    const on = lights.filter(light => light.intensity > 5)
    expect(on.length).toBeLessThanOrEqual(4)
    if (x < 75) expect(on.some(({ position }) => apart(position, stage) < .1), `${x}`).toBe(true)
    // And whoever rides along the lane gets real light too.
    expect(Math.min(...on.map(({ position }) => apart(position, { x, z: 336 }))), `${x}`).toBeLessThan(5)
  }
  wait(changes, .2, 22, { rider: { x: 0, z: 0 } })
})

it('brings neighbours in the evening, each to a place of their own', () => {
  const changes = createChanges(terrain)
  changes.show(done)
  wait(changes, 1, 12)
  expect(crowd(changes)).toHaveLength(0)
  wait(changes, 5, 20)
  const all = crowd(changes)
  expect(all).toHaveLength(audience.length + 3)
  audience.forEach(({ round }, i) => {
    const close = all.filter(one => apart(one.position, places9[i]!) < (round ? 1.4 : .1))
    expect(close.length, `${i}`).toBeGreaterThan(0)
  })
  for (const a of all) for (const b of all) if (a !== b) expect(apart(a.position, b.position)).toBeGreaterThan(.45)
  // There is still room to ride up to the circle.
  const centre = places.find(({ id }) => id === 'bandstand')!.position
  expect(terrain.resolve({ x: 62, z: 336 }, centre, .34).blocked).toBe(false)
  // Whoever is taking a delivery is not among them.
  wait(changes, .3, 20, { out: 'elvira' })
  expect(crowd(changes)).toHaveLength(audience.length + 2)
  expect(audience[0]!.way.at(-1)).toEqual(elvira.way.at(-1))
  wait(changes, .2, 20, { rider: { x: 0, z: 0 } })
  expect(crowd(changes)).toHaveLength(0)
})

it('sees them arrive along the lane when the lamps are handed over in the evening', () => {
  const changes = createChanges(terrain), rider = { x: 54, z: 331.4 }
  changes.show(before)
  wait(changes, 6, 20.5, { rider, out: 'elvira' })
  changes.show(done, true)
  wait(changes, .1, 20.5, { rider, out: 'elvira' })
  const others = crowd(changes).filter(one => apart(one.position, bandstand) > 4)
  expect(others).toHaveLength(audience.length - 1)
  for (const one of others) expect(apart(one.position, bandstand)).toBeGreaterThan(15)
  wait(changes, 24, 20.5, { rider })
  for (const one of crowd(changes)) expect(apart(one.position, bandstand)).toBeLessThan(14)
  wait(changes, .2, 20.5, { rider: { x: 0, z: 0 } })
}, 60_000)

it('dances in time, claps between one tune and the next, and goes home after midnight', () => {
  const changes = createChanges(terrain), pair = () => crowd(changes).filter(one => apart(one.position, { x: 51.4, z: 340.6 }) < 1.6)
  changes.show(done)
  wait(changes, 6, 21, { dt: .05 })
  const from = now, sound = () => changes.sounds.map(one => one.sound).sort()
  expect(clock.on).toBe(true)
  expect(sound()).toEqual(['bandstand'])
  const seen: number[] = []
  for (let i = 0; i < 24; i++) {
    wait(changes, .4, 21, { dt: .05 })
    const [a, b] = pair()
    expect(pair()).toHaveLength(2)
    expect(apart(a!.position, b!.position)).toBeGreaterThan(.45)
    expect(apart(a!.position, b!.position)).toBeLessThan(.65)
    // Face to face.
    expect(Math.cos(a!.rotation.y - b!.rotation.y)).toBeLessThan(-.95)
    seen.push(a!.rotation.y)
  }
  expect(Math.max(...seen.map(Math.sin)) - Math.min(...seen.map(Math.sin))).toBeGreaterThan(1.8)
  // Up to the end of the tune.
  while (clock.beat < trio.end + 1 && now < from + trio.beats * beat) wait(changes, .2, 21, { dt: .1 })
  expect(sound()).toEqual(['applause', 'bandstand'])
  wait(changes, (trio.beats - trio.end) * beat, 21)
  expect(sound()).toEqual(['bandstand'])
  // One last round of applause once the music is over.
  wait(changes, 3, 0.02)
  expect(sound()).toEqual(['applause'])
  wait(changes, 8, 0.02)
  expect(sound()).toEqual([])
  wait(changes, 1, 4)
  expect(crowd(changes)).toHaveLength(0)
}, 60_000)

it('draws the new neighbours like everybody else', () => {
  for (const look of listeners) {
    const person = createPerson(look)
    expect(person.triangles).toBeLessThan(10_000)
    person.dispose()
  }
  expect(new Set(listeners.map(look => JSON.stringify(look))).size).toBe(listeners.length)
})
