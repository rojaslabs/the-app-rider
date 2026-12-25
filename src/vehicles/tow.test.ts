import { Vector3 } from 'three'
import { expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import type { CargoKind, Controls, Tail, Terrain } from '../core/contracts'
import { createDriver } from './index'
import { towing } from './tow'

const flat: Terrain = { height: () => 0, surface: () => 'street', resolve: (_, position) => ({ position, blocked: false }) }
const climb: Terrain = { ...flat, height: p => -.13 * p.z }
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

type Trip = {
  fps?: number, world?: Terrain, start?: { side?: number, back?: number, speed?: number }, cargo?: CargoKind
  // Speed (m/s) and turning rate (rad/s) of whatever pulls, by the second.
  pace?: (t: number) => number, bend?: (t: number) => number
  tail?: Partial<Tail> // what there is to hold on to, when it is not a plain rope
}
// A tail that drives north from the origin and a rider behind it. As in the game, the rider goes
// first and hears about the tail as it was one frame ago.
function trip({ fps = 60, world = flat, start = {}, cargo, pace = t => Math.min(9.5, 4.5 + .9 * t), bend = () => 0, tail: bar }: Trip = {}) {
  const dt = 1 / fps, { side = 0, back = 2.4, speed = 4.5 } = start, bus = new Bus(), knocks = vi.fn()
  bus.on('collision', knocks)
  const driver = createDriver({ x: side, z: back, yaw: 0, speed }, bus)
  if (cargo) driver.carry(cargo)
  let pose = driver.step(0, { throttle: 0, steer: 0, brake: false }, world), t = 0
  const tail = { ...bar, x: 0, z: 0, yaw: 0, speed: pace(0) }
  const seen = { jump: 0, turn: 0, roll: 0, effort: 0, skid: 0, slips: 0 }
  let was = false
  return {
    driver, tail, seen, knocks,
    get pose() { return pose }, get t() { return t },
    // Where the rider is with respect to the wake.
    get side() { return (pose.x - tail.x) * Math.cos(tail.yaw) + (pose.z - tail.z) * Math.sin(tail.yaw) },
    get back() { return -(pose.x - tail.x) * Math.sin(tail.yaw) + (pose.z - tail.z) * Math.cos(tail.yaw) },
    go(seconds: number, controls: Partial<Controls> = {}, offer = true) {
      for (let i = 0; i < Math.round(seconds * fps); i++) {
        const before = pose, { x, z } = driver.model.position
        driver.tow(offer ? tail : undefined)
        pose = driver.step(dt, { throttle: 0, steer: 0, brake: false, ...controls }, world)
        const { feedback, model } = driver, allowed = Math.max(before.speed, pose.speed, 1) * dt
        seen.jump = Math.max(seen.jump, Math.hypot(pose.x - before.x, pose.z - before.z) - allowed, Math.hypot(model.position.x - x, model.position.z - z) - allowed)
        seen.turn = Math.max(seen.turn, Math.abs(turned(pose.yaw - before.yaw)) / dt)
        seen.roll = Math.max(seen.roll, Math.abs(model.getObjectByName('body')!.rotation.z))
        seen.effort = Math.max(seen.effort, feedback!.effort)
        seen.skid = Math.max(seen.skid, feedback!.skid ?? 0)
        if (was && !feedback!.towed && controls.grab) seen.slips++
        was = !!feedback!.towed
        t += dt
        const w = bend(t)
        tail.speed = pace(t)
        tail.yaw += w * dt / 2
        tail.x += Math.sin(tail.yaw) * tail.speed * dt
        tail.z -= Math.cos(tail.yaw) * tail.speed * dt
        tail.yaw += w * dt / 2
      }
      return pose
    },
  }
}
const grab = { grab: true }

it('takes the rope only within reach and with the button held', () => {
  const near = trip()
  near.go(.2)
  // The rope is there, waiting for a hand.
  expect(near.driver.feedback!.towed).toBe(false)
  near.go(.2, grab)
  expect(near.driver.feedback!.towed).toBe(true)
  const far = trip({ start: { back: towing.rope + towing.reach + .3 } })
  far.go(.05, grab)
  expect(far.driver.feedback!.towed).toBeUndefined()
  const beside = trip({ start: { side: towing.reach + .2, back: towing.rope } })
  beside.go(.05, grab)
  expect(beside.driver.feedback!.towed).toBeUndefined()
  const nobody = trip()
  nobody.go(.5, grab, false)
  expect(nobody.driver.feedback!.towed).toBeUndefined()
})

it('pulls uphill at 13 % to 9 m/s and more without a single pedal stroke', () => {
  const r = trip({ world: climb })
  r.go(9, grab)
  expect(r.pose.speed).toBeGreaterThanOrEqual(9)
  expect(r.driver.feedback!.towed).toBe(true)
  expect(r.driver.feedback!.grade).toBeCloseTo(.13, 2)
  expect(r.seen.effort).toBe(0)
  expect(r.back).toBeCloseTo(towing.trail, 0)
  expect(r.side).toBeCloseTo(towing.aside, 1)
})

it('moves to each side of the wake, and opens outwards in the bends', () => {
  const r = trip()
  r.go(3, grab)
  r.go(3, { ...grab, steer: 1 })
  expect(r.side).toBeGreaterThan(1)
  expect(r.side).toBeLessThanOrEqual(towing.sway + .05)
  r.go(4, { ...grab, steer: -1 })
  expect(r.side).toBeLessThan(-1)
  expect(r.side).toBeGreaterThanOrEqual(-towing.sway - .05)
  expect(r.driver.feedback!.towed).toBe(true)
  // Turning right, the rider swings out to the left.
  const curve = trip({ pace: () => 7, bend: t => t > 2 ? .3 : 0 })
  curve.go(6, grab)
  expect(curve.side).toBeLessThan(towing.aside - .15)
  expect(curve.side).toBeGreaterThan(-towing.tilt)
  expect(curve.driver.feedback!.towed).toBe(true)
})

it('lets go keeping its speed, which fades little by little, without a jump', () => {
  for (const release of [{}, { brake: true, grab: true }]) {
    const r = trip()
    r.go(8, grab)
    const before = r.pose.speed
    expect(before).toBeGreaterThan(9)
    r.go(1 / 60, release)
    expect(r.driver.feedback!.towed).toBeFalsy()
    expect(r.pose.speed).toBeGreaterThan(before - .35)
    if (release.brake) continue
    const speeds = Array.from({ length: 30 }, () => r.go(.1).speed)
    speeds.slice(1).forEach((v, i) => { expect(speeds[i]! - v).toBeLessThan(.2) })
    // Three seconds later it still rolls faster than anybody pedals up here.
    expect(speeds[9]).toBeGreaterThan(7.5)
    expect(speeds[29]).toBeLessThan(speeds[0]!)
    expect(r.seen.jump).toBeLessThan(.02)
    expect(r.seen.slips).toBe(0)
  }
})

it('waits a second before the next grab', () => {
  const r = trip({ pace: () => 4.5 })
  r.go(2, grab)
  r.go(.05)
  r.go(.8, grab)
  expect(r.driver.feedback!.towed).toBeUndefined()
  r.go(.4, grab)
  expect(r.driver.feedback!.towed).toBe(true)
})

const slips: [string, Trip, Partial<Controls>, number][] = [
  // Holding outwards all along a tight bend.
  ['leans out for too long', { pace: () => 8, bend: t => t > 1.5 ? .5 : 0 }, { steer: -1 }, 6],
  ['hits a wall', { world: { ...flat, resolve: (from, to) => to.z < -25 ? { position: from, blocked: true } : { position: to, blocked: false } } }, {}, 6],
  ['the rope gets too long', { pace: t => t < 2 ? 5 : 5 + 14 * (t - 2) }, {}, 6],
  ['the vehicle stops', { pace: t => Math.max(0, t < 2 ? 6 : 6 - 3 * (t - 2)) }, {}, 5],
]
it.each(slips)('slips when it %s, with a wobble and without falling', (_, plan, controls, seconds) => {
  const r = trip(plan)
  r.go(1.4, grab)
  expect(r.driver.feedback!.towed).toBe(true)
  const calm = r.seen.roll
  r.go(seconds - 1.4, { ...grab, ...controls })
  expect(r.seen.slips).toBeGreaterThan(0)
  expect(r.seen.roll).toBeGreaterThan(calm)
  // The balance never goes past its limit and the ride goes on.
  expect(r.seen.roll).toBeLessThan(.67)
  expect(r.seen.jump).toBeLessThan(.02)
  const { x, z } = r.pose
  const after = r.go(3, { throttle: 1 }, false)
  if (!r.knocks.mock.calls.length) expect(Math.hypot(after.x - x, after.z - z)).toBeGreaterThan(5)
  expect(Math.abs(r.driver.model.getObjectByName('body')!.rotation.z)).toBeLessThan(.2)
})

it('slips when the vehicle goes away from one frame to the next', () => {
  const r = trip()
  r.go(2, grab)
  r.go(.1, grab, false)
  expect(r.seen.slips).toBe(1)
  expect(r.pose.speed).toBeGreaterThan(5)
})

it('does not brace for the vehicle ahead', () => {
  // Something that always claims there is a wall two metres away.
  const walled: Terrain = { ...flat, ahead: () => ({ distance: 2, turn: 1.5 }) }
  const r = trip({ world: walled, start: { speed: 2.5 } })
  r.go(6, grab)
  expect(r.seen.skid).toBe(0)
  expect(r.pose.speed).toBeGreaterThan(8)
})

it('feels the same at 30, 60 and 120 frames per second', () => {
  const plan = (fps: number) => {
    const r = trip({ fps, bend: t => t > 3 ? .22 * Math.sin((t - 3) * .8) : 0, start: { side: .8, back: 3 } }), marks: number[] = []
    for (const steer of [0, 1, 0, -1, 0]) { r.go(1.5, { ...grab, steer }); marks.push(r.side, r.back, r.pose.speed) }
    r.go(2)
    expect(r.seen.slips).toBe(0)
    return [...marks, r.pose.x, r.pose.z, r.pose.speed]
  }
  const [slow, usual, fast] = [plan(30), plan(60), plan(120)] as [number[], number[], number[]]
  slow.forEach((v, i) => { expect(Math.abs(v - fast[i]!), `30 fps, ${i}`).toBeLessThan(.12); expect(Math.abs(usual[i]! - fast[i]!), `60 fps, ${i}`).toBeLessThan(.06) })
})

it('keeps the load alive while being pulled', () => {
  const rough = trip({ cargo: 'liquid', bend: t => .5 * Math.sin(t * 2.4) })
  rough.go(6, grab)
  expect(rough.driver.feedback!.cargo!.kind).toBe('liquid')
  expect(Math.abs(rough.driver.feedback!.cargo!.gauge)).toBeGreaterThan(.02)
  const cake = trip({ cargo: 'delicate' })
  cake.go(8, grab)
  expect(cake.driver.feedback!.cargo!.state).toBe('intact')
  // Something wide that catches on a post pulls the hand off the rope.
  const post = trip({ cargo: 'wide', world: { ...flat, resolve: (from, to, r) => Math.hypot(to.x - .7, to.z + 20) < .3 + r ? { position: from, blocked: true } : { position: to, blocked: false } } })
  post.go(6, grab)
  expect(post.seen.slips + post.knocks.mock.calls.length).toBeGreaterThan(0)
})

it('reaches out with one arm in a quarter of a second and keeps the other on the handlebar', () => {
  const r = trip(), grip = r.driver.model.getObjectByName('grip')!
  r.go(.5, grab)
  // In front of the handlebar, higher than it and to the right.
  expect(grip.position.z).toBeLessThan(-.4)
  expect(grip.position.y).toBeGreaterThan(1.1)
  expect(grip.position.x).toBeGreaterThan(0)
})

it('does not hop while holding on, and takes the rope only once back on the ground', () => {
  const r = trip({ pace: () => 7, start: { speed: 7 } })
  r.go(1, grab)
  r.go(.5, { ...grab, crouch: true })
  expect(r.driver.feedback!.crouch).toBeUndefined()
  let highest = 0
  for (let i = 0; i < 40; i++) { r.go(1 / 60, { ...grab, hop: i === 0 }); highest = Math.max(highest, r.driver.feedback!.air ?? 0) }
  expect(highest).toBe(0)
  expect(r.driver.feedback!.towed).toBe(true)
  // Letting go and hopping right away is a plain hop.
  r.go(.1, { crouch: true })
  r.go(1 / 60, { hop: true })
  r.go(.1)
  expect(r.driver.feedback!.air).toBeGreaterThan(.05)
  expect(r.seen).toMatchObject({ slips: 0 })
  expect(r.seen.jump).toBeLessThan(.02)

  const early = trip({ pace: () => 6, start: { speed: 6 } })
  early.go(.2, { crouch: true })
  early.go(1 / 60, { hop: true, grab: true })
  let flown = 0
  for (let i = 0; i < 120 && !early.driver.feedback!.towed; i++) {
    early.go(1 / 60, grab)
    if (early.driver.feedback!.air === undefined) continue
    flown++
    expect(early.driver.feedback!.towed).toBeUndefined()
  }
  expect(flown).toBeGreaterThan(20)
  expect(early.driver.feedback!.towed).toBe(true)
  expect(early.seen.jump).toBeLessThan(.02)
})

it('lets go when a gate knocks the bicycle, without a jump', () => {
  for (const keep of [.7, -.2]) {
    const r = trip({ pace: () => 7, start: { speed: 7 } })
    r.go(2, grab)
    r.driver.knock!(keep)
    r.go(1 / 60, grab)
    expect(r.driver.feedback!.towed).toBeFalsy()
    r.go(.5, grab)
    expect(r.pose.speed).toBeLessThan(5.5)
    expect(r.seen.jump).toBeLessThan(.02)
    expect(r.seen.roll).toBeLessThan(.67)
  }
})

// The bar at the back of the bus: rigid, close, and as wide as the hand may slide.
const bar = { rope: .8, height: 1.14, rail: .95, trail: 1.22 }
it('holds on to a bar closer than to a rope, with the hand always on it', () => {
  const r = trip({ tail: bar, pace: t => Math.min(11, 4.5 + .7 * t), start: { back: 1.6 } }), hand = new Vector3(), grip = r.driver.model.getObjectByName('grip')!
  for (const steer of [0, 1, 0, -1, 0]) {
    r.go(2.4, { ...grab, steer })
    r.driver.model.updateMatrixWorld(true)
    grip.getWorldPosition(hand)
    const side = (hand.x - r.tail.x) * Math.cos(r.tail.yaw) + (hand.z - r.tail.z) * Math.sin(r.tail.yaw), back = (hand.z - r.tail.z) * Math.cos(r.tail.yaw) - (hand.x - r.tail.x) * Math.sin(r.tail.yaw)
    expect(Math.abs(side)).toBeLessThan(bar.rail + .12)
    expect(Math.abs(back - bar.rope)).toBeLessThan(.09)
    expect(Math.abs(hand.y - bar.height)).toBeLessThan(.25)
  }
  expect(r.pose.speed).toBeGreaterThan(10.5)
  expect(r.back).toBeCloseTo(bar.trail, 0)
  expect(r.seen.slips).toBe(0)
})

it.each([30, 60, 120])('does not run into the bus when it stops, and takes the bar again when it leaves, at %d fps', fps => {
  // Braking as gently as a bus does, six seconds at the stop, and on its way again.
  const r = trip({ fps, tail: bar, start: { back: 1.6, speed: 9 }, pace: t => t < 3 ? 11 : t < 10.4 ? Math.max(0, 11 - 1.5 * (t - 3)) : t < 16.4 ? 0 : Math.min(9, 1.2 * (t - 16.4)) })
  let closest = Infinity, last = 0
  for (let i = 0; i < 18 * fps; i++) {
    r.go(1 / fps, grab)
    if (r.driver.feedback!.towed) { closest = Math.min(closest, r.back); last = r.pose.speed }
    else if (r.t < 16) break
  }
  // The front wheel stays off the bumper, and the hand lets go when there is nothing left to pull.
  expect(r.seen.slips).toBe(1)
  expect(closest).toBeGreaterThan(.87)
  expect(last).toBeLessThan(.8)
  r.go(18 - r.t, grab)
  expect(r.seen.jump).toBeLessThan(.02)
  r.go(4, grab)
  expect(r.driver.feedback!.towed).toBe(true)
  expect(r.pose.speed).toBeGreaterThan(5)
})
