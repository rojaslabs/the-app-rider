import { expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import type { CargoKind, Controls, Terrain } from '../core/contracts'
import { drafting } from './draft'
import { createDriver } from './index'

const flat: Terrain = { height: () => 0, surface: () => 'street', resolve: (_, position) => ({ position, blocked: false }) }
const climb: Terrain = { ...flat, height: p => -.1 * p.z }

type Trip = {
  fps?: number, world?: Terrain, side?: number, back?: number, speed?: number, cargo?: CargoKind
  // Speed (m/s) and turning rate (rad/s) of the box, by the second.
  pace?: (t: number) => number, bend?: (t: number) => number
}
// A tall box that drives north from the origin, and a rider behind it.
function trip({ fps = 60, world = flat, side = 0, back = 6, speed = 7, cargo, pace = () => 9, bend = () => 0 }: Trip = {}) {
  const dt = 1 / fps, bus = new Bus(), knocks = vi.fn(), driver = createDriver({ x: side, z: back, yaw: 0, speed }, bus)
  bus.on('collision', knocks)
  if (cargo) driver.carry(cargo)
  let pose = driver.step(0, { throttle: 0, steer: 0, brake: false }, world), t = 0
  const tail = { x: 0, z: 0, yaw: 0, speed: pace(0) }, seen = { jump: 0, closest: Infinity, fastest: 0, brake: 0, roll: 0, high: 0 }
  return {
    driver, tail, seen, knocks,
    get pose() { return pose },
    get back() { return -(pose.x - tail.x) * Math.sin(tail.yaw) + (pose.z - tail.z) * Math.cos(tail.yaw) },
    get draft() { return driver.feedback!.draft ?? 0 },
    go(seconds: number, controls: Partial<Controls> | (() => Partial<Controls>) = {}, offer = true) {
      for (let i = 0; i < Math.round(seconds * fps); i++) {
        const before = pose, { x, y, z } = driver.model.position
        driver.draft(offer ? tail : undefined)
        pose = driver.step(dt, { throttle: 0, steer: 0, brake: false, ...(typeof controls === 'function' ? controls() : controls) }, world)
        const { feedback, model } = driver, allowed = Math.max(before.speed, pose.speed, 1) * dt
        seen.jump = Math.max(seen.jump, Math.hypot(pose.x - before.x, pose.z - before.z) - allowed, Math.hypot(model.position.x - x, model.position.z - z) - allowed, Math.abs(model.position.y - y) - 6 * dt)
        seen.brake = Math.max(seen.brake, (before.speed - pose.speed) / dt)
        seen.fastest = Math.max(seen.fastest, pose.speed)
        seen.roll = Math.max(seen.roll, Math.abs(model.getObjectByName('body')!.rotation.z))
        seen.high = Math.max(seen.high, feedback!.air ?? 0)
        t += dt
        const w = bend(t)
        tail.speed = pace(t)
        tail.yaw += w * dt / 2
        tail.x += Math.sin(tail.yaw) * tail.speed * dt
        tail.z -= Math.cos(tail.yaw) * tail.speed * dt
        tail.yaw += w * dt / 2
        seen.closest = Math.min(seen.closest, this.back)
      }
      return pose
    },
  }
}
const pedal = { throttle: 1 }

it('shelters between three and nine metres behind the box, and less than one aside', () => {
  for (const [side, back, sheltered] of [[0, 3.3, true], [0, 8.6, true], [.8, 6, true], [-.8, 6, true], [0, 2.6, false], [0, 9.6, false], [1.3, 6, false], [-1.3, 6, false], [0, -6, false]] as const) {
    const r = trip({ side, back, speed: 9 })
    r.go(.1)
    expect(r.draft > 0, `${side}, ${back}`).toBe(sheltered)
  }
  // Neither coming the other way nor behind something that hardly moves.
  const slow = trip({ pace: () => 3, speed: 3 })
  slow.go(.5)
  expect(slow.draft).toBe(0)
  expect(slow.driver.feedback!.draft).toBeUndefined()
})

it('takes half a second to come in and another half to go', () => {
  const r = trip({ speed: 9 }), marks: number[] = []
  for (let i = 0; i < 6; i++) { r.go(.1, pedal); marks.push(r.draft) }
  marks.slice(1).forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(marks[i]!) })
  expect(marks[1]).toBeGreaterThan(.1)
  expect(marks[2]).toBeLessThan(.8)
  expect(marks[4]).toBeCloseTo(1, 5)
  r.go(.25, pedal, false)
  expect(r.draft).toBeCloseTo(.5, 1)
  r.go(.3, pedal, false)
  expect(r.draft).toBe(0)
})

it('lets the rider follow at nine metres per second without running into the box', () => {
  for (const world of [flat, climb]) for (const cargo of ['normal', 'heavy'] as const) {
    const r = trip({ world, cargo })
    r.go(12, pedal)
    expect(r.pose.speed, cargo).toBeCloseTo(9, 0)
    expect(r.back).toBeGreaterThan(drafting.from)
    expect(r.back).toBeLessThan(drafting.keep + 1)
    expect(r.draft).toBe(1)
    expect(r.driver.feedback!.effort).toBeGreaterThan(0)
  }
  // On its own, on the flat, nobody gets that far.
  const alone = trip()
  alone.go(12, pedal, false)
  expect(alone.pose.speed).toBeLessThan(8.3)
})

it('reaches twelve metres per second behind a faster box, and never more', () => {
  const r = trip({ pace: t => Math.min(12, 9 + .8 * t) })
  r.go(12, pedal)
  expect(r.pose.speed).toBeGreaterThan(11.7)
  expect(r.seen.fastest).toBeLessThan(12.1)
  expect(r.draft).toBe(1)
})

it('fades the extra speed little by little once out in the wind', () => {
  const r = trip()
  r.go(8, pedal)
  const speeds = [r.pose.speed, ...Array.from({ length: 30 }, () => r.go(.1, pedal, false).speed)]
  speeds.slice(1).forEach((v, i) => { expect(speeds[i]! - v).toBeLessThan(.12) })
  expect(speeds[10]).toBeGreaterThan(8.2)
  expect(speeds[30]).toBeLessThan(8.3)
  expect(r.seen.jump).toBeLessThan(.02)
})

it('eases off when the box slows down, without skidding into it', () => {
  // As hard as a lorry does it on its own, and as hard as when somebody crosses.
  for (const hard of [2, 6]) {
    const r = trip({ pace: t => t < 5 ? 9 : Math.max(4.5, 9 - hard * (t - 5)) })
    r.go(12, pedal)
    expect(r.seen.closest, `${hard}`).toBeGreaterThan(2.6)
    expect(r.seen.brake).toBeLessThan(drafting.check + .5)
    expect(r.driver.feedback!.skid).toBeUndefined()
    expect(r.pose.speed).toBeCloseTo(4.5, 0)
  }
})

it('follows the wake round a bend', () => {
  const r = trip({ bend: t => t > 3 ? .13 : 0 })
  let least = 1
  // Steering along the way the box came: on its circle, as far behind as the rider is.
  r.go(3, pedal)
  r.go(8, () => {
    const { tail, back } = r, k = .13 / 9, ahead = Math.max(0, back - 3), aim = { x: tail.x - Math.sin(tail.yaw) * ahead + Math.cos(tail.yaw) * k * ahead ** 2 / 2, z: tail.z + Math.cos(tail.yaw) * ahead + Math.sin(tail.yaw) * k * ahead ** 2 / 2 }
    const turn = Math.atan2(aim.x - r.pose.x, r.pose.z - aim.z) - r.pose.yaw
    least = Math.min(least, r.draft)
    return { throttle: 1, steer: Math.max(-1, Math.min(1, 1.6 * Math.atan2(Math.sin(turn), Math.cos(turn)))) }
  })
  expect(least).toBeGreaterThan(.95)
})

it('hops in the shelter without a jump of position, a fall or a knock', () => {
  const r = trip()
  r.go(5, pedal)
  for (let k = 0; k < 3; k++) {
    r.go(.4, { throttle: 1, crouch: true })
    r.go(1 / 60, { throttle: 1, hop: true })
    r.go(1.4, pedal)
  }
  expect(r.seen.high).toBeGreaterThan(.3)
  expect(r.seen.jump).toBeLessThan(.03)
  expect(r.seen.closest).toBeGreaterThan(drafting.from - .2)
  expect(r.seen.roll).toBeLessThan(.3)
  expect(r.knocks).not.toHaveBeenCalled()
  expect(r.pose.speed).toBeCloseTo(9, 0)
  expect(r.draft).toBe(1)
})

it('feels the same at 20, 60 and 120 frames per second', () => {
  const plan = (fps: number) => {
    const r = trip({ fps, back: 8, pace: t => 9 + Math.sin(t) }), marks: number[] = []
    for (let i = 0; i < 6; i++) { r.go(1, pedal); marks.push(r.pose.speed, r.back) }
    r.go(1.5, pedal, false)
    return [...marks, r.pose.speed]
  }
  const [slow, usual, fast] = [plan(20), plan(60), plan(120)] as [number[], number[], number[]]
  slow.forEach((v, i) => { expect(Math.abs(v - fast[i]!), `20 fps, ${i}`).toBeLessThan(.3); expect(Math.abs(usual[i]! - fast[i]!), `60 fps, ${i}`).toBeLessThan(.1) })
})

it('shows some threads of wind only in the shelter', () => {
  const r = trip(), streaks = r.driver.model.getObjectByName('streaks')!
  r.go(.2, pedal, false)
  expect(streaks.visible).toBe(false)
  r.go(1, pedal)
  expect(streaks.visible).toBe(true)
})
