import { expect, it } from 'vitest'
import type { Floor } from '../core/contracts'

import { herds } from './animals'
import { fleet } from './fleet'
import { offshore } from './landform'
import { camp, mill, woods } from './outland'
import { createSoundscape } from './soundscape'
import { belfry } from './stops/first'
import { carousel } from './stops/plain'
import { boats } from './stops/port'
import { landings } from './water'

const day = { hour: 11, night: 0, rain: 0 }, dark = { hour: 23, night: 1, rain: 0 }
type Cars = Parameters<typeof createSoundscape>[0]['cars']
const animals = { groups: herds.map(herd => ({ herd, flock: [{ x: herd.x - 2, z: herd.z }, { x: herd.x + 4, z: herd.z + 2 }] })) }
const build = (cars: Cars = []) => createSoundscape({ cars }, animals)
function listen(p: { x: number, z: number }, sky = day, floor?: Floor, scape = build(), seconds = 1, fps = 20) {
  for (let i = 0; i < seconds * fps; i++) scape.update(1 / fps, i / fps, { yaw: 0, speed: 0, ...p }, sky, floor)
  return scape
}
const names = (scape: ReturnType<typeof build>) => new Set(scape.sounds.map(o => o.sound))
const meadow = { x: 300, z: 130 }

it('hears every place from where it stands', () => {
  const heard = new Set<string>()
  for (const [name, p, sky] of [
    ['waves', { x: 18, z: -26 }, day], ['mill', mill, day], ['carousel', carousel, day], ['boat', boats[1]!, day], ['harbour', { x: 386, z: -10 }, day],
    ['flock', herds[0]!, day], ['cascade', landings[0]!, day], ['cascade', landings[3]!, day], ['brook', { x: -31, z: 24 }, day], ['leaves', camp, day],
    ['gull', { x: 18, z: -26 }, day], ['frog', herds.find(o => o.species === 'frog')!, dark], ['cricket', meadow, dark],
  ] as const) {
    const scape = listen(p, sky)
    for (const o of scape.sounds) heard.add(o.sound)
    const closest = Math.min(...scape.sounds.filter(o => o.sound === name).map(o => Math.hypot(o.x - p.x, o.z - p.z)))
    expect(closest, name).toBeLessThan(40)
    expect(new Set(scape.sounds.map(o => o.id)).size).toBe(scape.sounds.length)
    for (const o of scape.sounds) expect(o.level).toBeGreaterThan(0)
  }
  expect([...heard].some(name => ['sparrow', 'thrush', 'whistler', 'dove'].includes(name))).toBe(true)
})

it('laps under whoever is over the lake, and keeps the waves at the waterline', () => {
  const bridge = listen({ x: 0, z: -44 }, day, 'bridge')
  expect(names(bridge)).toContain('lapping')
  for (const { sound, x, z } of bridge.sounds) if (sound === 'lapping') expect(z).toBeLessThan(offshore(x, 0))
  expect(names(listen({ x: 0, z: -20 }))).not.toContain('lapping')
})

it('has birds by day, crickets on dry nights, frogs on any night, and no bird under heavy rain', () => {
  const birds = ['sparrow', 'thrush', 'whistler', 'dove', 'gull'], singing = (scape: ReturnType<typeof build>) => [...names(scape)].filter(name => birds.includes(name)).length
  const frogs = herds.find(o => o.species === 'frog')!
  expect(singing(listen(camp))).toBeGreaterThan(0)
  expect(singing(listen(camp, { ...day, rain: 1 }))).toBe(0)
  expect(singing(listen(camp, dark))).toBe(0)
  for (const name of ['cricket', 'frog']) expect(names(listen(meadow))).not.toContain(name)
  expect(names(listen(meadow, { ...dark, rain: 1 }))).not.toContain('cricket')
  expect(names(listen(frogs, { ...dark, rain: 1 }))).toContain('frog')
})

it('rings the hermitage when the clock strikes on its own, not when somebody moves it', () => {
  const scape = build(), at = (hour: number) => { scape.update(.05, 0, { ...belfry, yaw: 0, speed: 0 }, { ...day, hour }); return names(scape).has('chapel') }
  expect([at(11), at(12.5), at(16.99)].includes(true)).toBe(false)
  let rung = 0
  for (let i = 0; i < 60 * 20; i++) if (at(16.99 + i * .05 * 24 / 840)) rung += .05
  expect(rung).toBeGreaterThan(11)
  expect(rung).toBeLessThan(15)
})

it('hears the Plaza de los Tilos fountain and chimes the Isla Brisa clock tower on the hour', () => {
  const nearFountain = listen({ x: -4, z: -206 }, day)
  expect(names(nearFountain)).toContain('fountain')
  expect(names(listen({ x: 100, z: -213 }, day))).not.toContain('fountain')

  const scape = build()
  const at = (hour: number) => { scape.update(.05, 0, { x: 22, z: -329, yaw: 0, speed: 0 }, { ...day, hour }); return names(scape).has('clock') }
  expect(at(10.99)).toBe(false)
  let rung = 0
  for (let i = 0; i < 25 * 20; i++) if (at(10.99 + i * .05 * 24 / 840)) rung += .05
  expect(rung).toBeGreaterThan(7)
  expect(rung).toBeLessThan(12)
})

it('makes a car sound higher while it comes and lower once it leaves', () => {
  const position = { x: meadow.x + 3, z: meadow.z - 40 }, car = { model: { position, rotation: { y: 0 } }, speed: 12, special: false, type: fleet.car }
  const scape = build([car, { ...car, special: true }]), pitch = (z: number, speed = 12, rider = 0) => {
    position.z = z
    car.speed = speed
    scape.update(.05, 0, { ...meadow, yaw: 0, speed: rider }, day)
    const heard = scape.sounds.filter(o => o.sound === 'car')
    // The special one has its own engine.
    expect(heard).toHaveLength(1)
    return heard[0]!.pitch!
  }
  // It drives south, over the rider who looks north.
  const coming = pitch(meadow.z - 40), beside = pitch(meadow.z), leaving = pitch(meadow.z + 40)
  expect(coming).toBeGreaterThan(beside * 1.05)
  expect(leaving).toBeLessThan(beside * .95)
  // Riding towards it raises the note a little more.
  expect(pitch(meadow.z - 40, 12, 8)).toBeGreaterThan(coming)
  scape.update(.05, 0, { x: meadow.x, z: meadow.z + 200, yaw: 0, speed: 0 }, day)
  expect(names(scape)).not.toContain('car')
})

it('knows what the rain falls on', () => {
  const wet = { ...day, rain: 1 }, field = listen(meadow, wet).air
  expect(field.rain).toBe(1)
  expect(Math.max(field.trees, field.wood, field.water)).toBeLessThan(.2)
  expect(listen(boats[1]!, wet, 'wood').air).toMatchObject({ wood: 1, water: 1 })
  expect(listen({ x: 10, z: 840 }, wet).air.water).toBe(1)
  const { x, z } = woods.find(o => o.kind === 'aspen' && o.h > 8)!
  expect(listen({ x: x + 1, z }, wet).air.trees).toBeGreaterThan(.6)
})

it('tells the same at 20, 60 and 120 frames per second, without more than a few sounds at once', () => {
  const ride = (fps: number) => {
    const scape = build(), seen: string[] = []
    let most = 0
    for (let i = 0; i <= 40 * fps; i++) {
      const t = i / fps
      scape.update(1 / fps, t, { x: -70 + 8 * t, z: 20, yaw: Math.PI / 2, speed: 8 }, day)
      most = Math.max(most, scape.sounds.length)
      if (t % 4 === 0) seen.push([...scape.sounds].map(o => o.sound).sort().join())
    }
    return { seen, most }
  }
  const [a, b, c] = [ride(20), ride(60), ride(120)]
  // The list is renewed five times per second: right at the edge something may come in one step later.
  const equal = (x: string[], y: string[]) => x.filter((o, i) => o === y[i]).length
  expect(equal(a.seen, b.seen)).toBeGreaterThanOrEqual(a.seen.length - 2)
  expect(equal(b.seen, c.seen)).toBeGreaterThanOrEqual(a.seen.length - 2)
  expect(b.most).toBeLessThan(26)
})
