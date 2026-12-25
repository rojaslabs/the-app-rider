import { expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import type { CargoKind, Controls, Terrain } from '../core/contracts'
import { createHop, hopping } from './hop'
import { createDriver } from './index'

const flat: Terrain = { height: () => 0, surface: () => 'street', resolve: (_, to) => ({ position: to, blocked: false }) }
const start = { x: 0, z: 0, yaw: 0, speed: 6 }
const idle: Controls = { throttle: 0, steer: 0, brake: false }
// Gathers for `held` seconds, lets go and rides on until a second has gone by.
function leap({ held = 0, fps = 60, kind, terrain = flat, speed = 6, more = {} }: { held?: number, fps?: number, kind?: CargoKind, terrain?: Terrain, speed?: number, more?: Partial<Controls> } = {}) {
  const driver = createDriver({ ...start, speed }, new Bus()), dt = 1 / fps
  if (kind) driver.carry(kind)
  let pose = driver.step(dt, idle, terrain), high = 0, up = 0, landings = 0, hardest = 0, dented = 0, steepest = 0
  for (let i = 0; i < Math.round(held * fps); i++) pose = driver.step(dt, { ...idle, crouch: true }, terrain)
  const gathered = driver.feedback?.crouch ?? 0, before = pose
  pose = driver.step(dt, { ...idle, ...more, hop: true }, terrain)
  for (let i = 0; i < fps * 1.2; i++) {
    const { air, landed = 0, bump = 0 } = driver.feedback!
    if (air !== undefined) { up += dt; high = Math.max(high, air) }
    if (landed) { landings++; hardest = Math.max(hardest, landed) }
    dented = Math.max(dented, bump)
    steepest = Math.max(steepest, Math.abs(driver.model.rotation.x))
    pose = driver.step(dt, { ...idle, ...more }, terrain)
  }
  return { driver, pose, before, high, up, landings, hardest, dented, gathered, steepest }
}

it('clears a kerb with a tap and more when fully gathered', () => {
  const tap = leap(), full = leap({ held: .6 })
  expect(tap.high).toBeGreaterThan(.2)
  expect(tap.high).toBeLessThan(.32)
  expect(full.high).toBeGreaterThan(tap.high * 1.35)
  expect(full.high).toBeLessThan(.48)
  expect(full.up).toBeGreaterThan(.45)
  expect(full.up).toBeLessThan(.8)
  expect(full.gathered).toBeGreaterThan(.9)
})

it('gives the same hop at 20, 60 and 120 fps', () => {
  const [slow, normal, fast] = [20, 60, 120].map(fps => leap({ held: .5, fps }))
  for (const one of [slow!, fast!]) {
    expect(Math.abs(one.high - normal!.high)).toBeLessThan(.05)
    expect(Math.abs(one.up - normal!.up)).toBeLessThan(.08)
  }
})

it('lands both wheels without tipping over, losing the way or most of the speed', () => {
  const { landings, hardest, steepest, pose, before, driver } = leap({ held: .5 }), rolling = createDriver({ ...start, speed: before.speed }, new Bus())
  let rolled = before
  for (let i = 0; i < 73; i++) rolled = rolling.step(1 / 60, idle, flat)
  expect(landings).toBeGreaterThanOrEqual(1)
  expect(landings).toBeLessThanOrEqual(2)
  expect(hardest).toBeGreaterThan(.5)
  expect(steepest).toBeGreaterThan(.03)
  expect(steepest).toBeLessThan(.3)
  // Barely slower than whoever stayed on the ground.
  expect(rolled.speed - pose.speed).toBeLessThan(.45)
  expect(Math.abs(pose.x)).toBeLessThan(.05)
  expect(Math.abs(driver.model.position.y)).toBeLessThan(.03)
})

it('needs some pace, solid ground and free hands', () => {
  expect(leap({ held: .5, speed: 0 }).up).toBe(0)
  const driver = createDriver(start, new Bus())
  driver.step(.02, idle, flat)
  driver.step(.02, { ...idle, hop: true }, flat)
  for (let i = 0; i < 8; i++) driver.step(.02, idle, flat)
  const { air } = driver.feedback!
  driver.step(.02, { ...idle, hop: true }, flat)
  driver.step(.02, idle, flat)
  // A second one in the air changes nothing.
  expect(driver.feedback!.air! - air!).toBeLessThan(.06)
})

it('jumps less with a heavy load, and never breaks a delicate one by itself', () => {
  expect(leap({ held: .5, kind: 'heavy' }).high).toBeLessThan(leap({ held: .5 }).high * .7)
  const light = leap({ held: .5, kind: 'light' })
  expect(light.high).toBeLessThan(.6)
  expect(light.up).toBeGreaterThan(leap({ held: .5 }).up)
  const { driver } = leap({ held: .5, kind: 'delicate' })
  expect(['intact', 'leaning']).toContain(driver.feedback!.cargo!.state)
  // One after another is another matter.
  let worst = 0
  for (let i = 0; i < 60 * 8; i++) {
    driver.step(1 / 60, { ...idle, throttle: 1, crouch: i % 48 < 24, hop: i % 48 === 24 }, flat)
    worst = Math.max(worst, driver.feedback!.cargo!.gauge)
  }
  expect(worst).toBeGreaterThan(.1)
  expect(driver.feedback!.cargo!.state).not.toBe('damaged')
})

it('cannot fly through what stops a wheel', () => {
  const wall: Terrain = { ...flat, resolve: (from, to) => to.z < -3 ? { position: { x: to.x, z: Math.min(from.z, Math.max(-3, to.z)) }, blocked: true } : { position: to, blocked: false } }
  expect(leap({ held: .4, terrain: wall }).pose.z).toBeGreaterThanOrEqual(-3.01)
})

it('feels no kerb it flies over', () => {
  // A step of 12 cm, 3 m ahead of the spot where the wheels leave the ground.
  const step: Terrain = { ...flat, height: p => p.z < -4.4 && p.z > -5 ? .12 : 0 }
  const rolled = createDriver(start, new Bus())
  let felt = 0
  for (let i = 0; i < 90; i++) { rolled.step(1 / 60, { ...idle, throttle: 1 }, step); felt = Math.max(felt, rolled.feedback!.bump ?? 0) }
  const over = leap({ held: .4, terrain: step })
  expect(felt).toBeGreaterThan(.3)
  expect(over.dented).toBeLessThan(felt)
})

it('keeps quiet about metres in the air and ignores the pedals', () => {
  const driver = createDriver(start, new Bus()), floor: Terrain = { ...flat, floor: () => ({ floor: 'wood' }) }
  driver.step(.02, idle, floor)
  driver.step(.02, { ...idle, hop: true }, floor)
  driver.step(.02, idle, floor)
  const { travelled } = driver.feedback!
  for (let i = 0; i < 10; i++) driver.step(.02, { ...idle, throttle: 1 }, floor)
  expect(driver.feedback!.air).toBeGreaterThan(.1)
  expect(driver.feedback!.effort).toBe(0)
  expect(driver.feedback!.travelled).toBe(travelled)
})

it('stands up again without a hop when the crouch is interrupted', () => {
  const hop = createHop(), leave = vi.fn()
  for (let i = 0; i < 30; i++) hop.step(.02, { down: true, up: false, free: true })
  expect(hop.crouch).toBeGreaterThan(.9)
  for (let i = 0; i < 30; i++) if (hop.step(.02, { down: false, up: false, free: true })) leave()
  expect(hop.crouch).toBe(0)
  expect(leave).not.toHaveBeenCalled()
  expect(hopping.high).toBeGreaterThan(hopping.low)
})
