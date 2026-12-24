import { afterEach, expect, it } from 'vitest'
import { Bus } from '../../src/core/bus'
import type { CargoKind } from '../../src/core/contracts'
import { breaking, meet, type Hit } from '../../src/gameplay/shortcuts'
import { createDriver } from '../../src/vehicles'
import { halfWheelbase } from '../../src/vehicles/contact'
import { gateways, type Gateway } from '../../src/world/gateways'
import { closed, terrain } from '../../src/world/terrain'

afterEach(() => { closed.length = 0 })

// A bicycle that rides at a gate the way main.ts does it, from `run` metres away.
function charge(gate: Gateway, { way = 1, fps = 60, speed = 0, run = 24, throttle = 1, cargo, until = () => false }: {
  way?: number, fps?: number, speed?: number, run?: number, throttle?: number, cargo?: CargoKind, until?: (hits: Hit[], since: number) => boolean
}) {
  closed.splice(0, closed.length, gate)
  const bus = new Bus(), yaw = gate.yaw + (way < 0 ? Math.PI : 0), dt = 1 / fps
  let pose = { x: gate.x - Math.sin(yaw) * run, z: gate.z + Math.cos(yaw) * run, yaw, speed }, bumps = 0, braked = false, since = 0, worst = 0
  const driver = createDriver(pose, bus), hits: Hit[] = [], left: number[] = []
  bus.on('collision', () => bumps++)
  if (cargo) driver.carry(cargo)
  for (let t = 0; t < 14 && !until(hits, since); t += dt) {
    const hit = meet(closed, pose, dt, throttle)
    if (hit) {
      hits.push(hit)
      driver.knock(hit.breaks ? breaking.keep : hit.speed > .8 ? -breaking.bounce : 0)
      if (hit.breaks) closed.length = 0
    }
    pose = driver.step(dt, { throttle, steer: 0, brake: false }, terrain) as typeof pose
    if (hit) left.push(pose.speed)
    if (!hits.length) braked ||= !!driver.feedback!.braking
    if (hits.length) { since += dt; worst = Math.max(worst, driver.feedback?.cargo?.gauge ?? 0) }
  }
  const on = ((pose.x - gate.x) * Math.sin(gate.yaw) - (pose.z - gate.z) * Math.cos(gate.yaw)) * way
  return { hits, left, bumps, braked, on, pose, worst, state: driver.feedback?.cargo?.state }
}
const ways = gateways.flatMap(gate => [1, -1].map(way => [`${gate.id} ${way > 0 ? 'forwards' : 'backwards'}`, gate, way] as const))

it('agrees on where the front wheel ends', () => {
  expect(breaking.nose).toBeCloseTo(halfWheelbase + .34)
})

it.each(ways)('%s: 25 m are enough to break it, with nothing braking on the way', (_, gate, way) => {
  const { hits, left, bumps, braked, on } = charge(gate, { way, run: 25, until: (_, since) => since > 1 })
  expect(hits).toHaveLength(1)
  expect(hits[0]!.breaks).toBe(true)
  expect(braked).toBe(false)
  expect(bumps).toBe(0)
  // Only a tenth of the speed is gone, and the rider is through.
  expect(left[0]! / hits[0]!.speed).toBeGreaterThan(.87)
  expect(left[0]! / hits[0]!.speed).toBeLessThan(.94)
  expect(on).toBeGreaterThan(3)
})

it.each(ways)('%s: gives way at 5 m/s and holds at 4.5', (_, gate, way) => {
  for (const fps of [20, 60, 120]) {
    const through = charge(gate, { way, fps, speed: 5.02, run: 1.05, until: (_, since) => since > 1 })
    expect(through.hits[0]!.breaks, `${fps} fps`).toBe(true)
    expect(through.on).toBeGreaterThan(2)
    const held = charge(gate, { way, fps, speed: 4.5, run: 1.05, throttle: 0, until: (_, since) => since > 3 })
    expect(held.hits[0]!.breaks, `${fps} fps`).toBe(false)
    // It comes back a little and stops, without a crash.
    expect(held.left[0]!).toBeLessThan(0)
    expect(held.left[0]!).toBeGreaterThan(-1.2)
    expect(held.bumps).toBe(0)
    expect(held.on).toBeLessThan(-.9)
    expect(held.on).toBeGreaterThan(-1.8)
    expect(held.pose.speed).toBe(0)
  }
})

it.each(ways)('%s: the same at 20, 60 and 120 frames a second', (_, gate, way) => {
  const runs = [20, 60, 120].map(fps => charge(gate, { way, fps, until: (_, since) => since > .5 }))
  for (const run of runs) {
    expect(run.hits.map(h => h.breaks)).toEqual([true])
    expect(Math.abs(run.hits[0]!.speed - runs[2]!.hits[0]!.speed)).toBeLessThan(.25)
    expect(Math.abs(run.pose.speed - runs[2]!.pose.speed)).toBeLessThan(.3)
  }
})

it('cannot be jumped over at 12 m/s and 20 frames a second', () => {
  const [gate] = gateways
  for (let run = 3; run < 3.7; run += .05) {
    const { hits } = charge(gate!, { fps: 20, speed: 12, run, until: hits => hits.length > 0 })
    expect(hits[0]?.breaks).toBe(true)
  }
})

it('leaning on it all day opens nothing', () => {
  const { hits, on } = charge(gateways[0]!, { run: 1.6 })
  expect(hits.length).toBeGreaterThan(1)
  expect(hits.some(h => h.breaks)).toBe(false)
  expect(on).toBeLessThan(-.5)
})

it.each(ways)('%s: an intact cake survives the blow', (_, gate, way) => {
  const { hits, state, worst } = charge(gate, { way, cargo: 'delicate', until: (_, since) => since > 1.5 })
  expect(hits[0]!.breaks).toBe(true)
  // It is felt, but far from enough on its own.
  expect(worst).toBeGreaterThan(.05)
  expect(worst).toBeLessThan(.5)
  expect(state).not.toBe('damaged')
  const slow = charge(gate, { way, cargo: 'delicate', speed: 4.8, run: 1.05, throttle: 0, until: (_, since) => since > 1.5 })
  expect(slow.hits[0]!.breaks).toBe(false)
  expect(slow.state).not.toBe('damaged')
})
