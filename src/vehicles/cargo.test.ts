import { Box3, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { Bus } from '../core/bus'
import type { CargoFeedback, CargoKind, Controls, Point, Terrain } from '../core/contracts'
import { cargoList } from '../data/cargo'
import { createBalance } from './balance'
import { createCargo, loads } from './cargo'
import { createDriver } from './index'

const flat: Terrain = { height: () => 0, surface: () => 'street', resolve: (_, position) => ({ position, blocked: false }) }
const dt = 1 / 60
// The same luck on every run.
const dice = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647
function ride(kind: CargoKind | undefined, world: Terrain = flat, speed = 0) {
  const driver = createDriver({ x: 0, z: 0, yaw: 0, speed }, new Bus())
  if (kind) driver.carry(kind)
  let pose = { x: 0, z: 0, yaw: 0, speed }
  const states = new Set<CargoFeedback['state']>()
  return {
    driver, states, get pose() { return pose },
    go(seconds: number, controls: Partial<Controls> | ((t: number) => Partial<Controls>) = {}) {
      for (let t = 0; t < seconds; t += dt) {
        pose = driver.step(dt, { throttle: 0, steer: 0, brake: false, ...typeof controls === 'function' ? controls(t) : controls }, world)
        if (driver.feedback?.cargo) states.add(driver.feedback.cargo.state)
      }
      return pose
    },
  }
}
const push = { throttle: 1 }

it('offers every load with its figures and what to try', () => {
  expect(cargoList.map(o => o.id).sort()).toEqual(Object.keys(loads).sort())
  for (const o of cargoList) for (const text of [o.name, o.about, o.values, o.test]) expect(text.length).toBeGreaterThan(3)
})

it('normal: changes nothing', () => {
  const bare = ride(undefined), loaded = ride('normal'), plan = (t: number) => ({ throttle: t < 3 ? 1 : 0, steer: Math.sin(t * 2) * .7, brake: t > 5 })
  expect(loaded.go(6, plan)).toEqual(bare.go(6, plan))
  expect(loads.normal).toEqual({ mass: 90, brake: 16, descent: 10, air: 1, wind: 0, reach: 0, unsteady: 1, turn: 1 })
})

it('delicate: arrives in one piece at an easy pace, but not flat out', () => {
  const easy = ride('delicate')
  for (let corner = 0; corner < 6; corner++) {
    easy.go(2.2, t => ({ throttle: easy.pose.speed < 3.6 ? 1 : 0, steer: t < 1.2 ? (corner % 2 ? -.5 : .5) : 0 }))
    easy.go(.35, { brake: corner % 3 === 2 })
  }
  expect(easy.states.has('damaged')).toBe(false)
  expect(easy.states.has('risky')).toBe(false)
  const wild = ride('delicate')
  for (let corner = 0; corner < 3; corner++) { wild.go(2.5, push); wild.go(1.3, { throttle: 1, steer: corner % 2 ? -1 : 1 }); wild.go(.6, { brake: true }) }
  expect(wild.driver.feedback!.cargo!.state).toBe('damaged')
  // Strapping it on again makes it as good as new.
  wild.driver.carry('delicate')
  wild.go(.1)
  expect(wild.driver.feedback!.cargo!.gauge).toBeLessThan(.05)
  // Unless it was already broken, as when the game is loaded halfway.
  wild.driver.carry('delicate', { broken: true })
  wild.go(4)
  expect(wild.driver.feedback!.cargo).toMatchObject({ state: 'damaged', gauge: 1 })
  wild.driver.carry('heavy', { broken: true })
  wild.go(.1)
  expect(wild.driver.feedback!.cargo!.state).toBe('carried')
})

it('delicate: stands up again in about three seconds', () => {
  const cargo = createCargo(), still = { speed: 0, yawRate: 0, yaw: 0, accel: 0, bump: 0, knock: 0, bell: false }
  cargo.carry('delicate')
  cargo.step(dt, { ...still, knock: .8 })
  expect(cargo.feedback(0).gauge).toBeGreaterThan(.7)
  for (let t = 0; t < 1; t += dt) cargo.step(dt, still)
  expect(cargo.feedback(0).gauge).toBeGreaterThan(.2)
  for (let t = 0; t < 2; t += dt) cargo.step(dt, still)
  expect(cargo.feedback(0).gauge).toBeLessThan(.05)
})

it('heavy: slow to start and to stop, faster downhill', () => {
  const start = (kind: CargoKind) => -ride(kind).go(3, push).z, stop = (kind: CargoKind) => { const r = ride(kind, flat, 7); return -r.go(2, { brake: true }).z }
  expect(start('heavy')).toBeLessThan(start('normal') * .88)
  expect(stop('heavy')).toBeGreaterThan(stop('normal') * 1.4)
  const slope: Terrain = { ...flat, height: p => .2 * p.z }, top = (kind: CargoKind) => ride(kind, slope).go(14, push).speed
  expect(top('normal')).toBeGreaterThan(9)
  expect(top('normal')).toBeLessThanOrEqual(10)
  expect(top('heavy')).toBeGreaterThan(top('normal') + .8)
  expect(top('heavy')).toBeLessThanOrEqual(12)
})

it('light: quicker off the line, higher off a ramp, and carried by gusts that a touch corrects', () => {
  expect(-ride('light').go(1.5, push).z).toBeGreaterThan(-ride('normal').go(1.5, push).z * 1.03)
  const ramp: Terrain = { ...flat, height: p => p.z > -14 ? 0 : p.z > -17 ? (-14 - p.z) * .22 : 0 }
  const flight = (kind: CargoKind) => {
    const r = ride(kind, ramp, 7)
    let high = 0
    for (let t = 0; t < 4; t += dt) { r.go(dt * .9, push); if (r.pose.z < -17.8) high = Math.max(high, r.driver.model.position.y) }
    return high
  }
  expect(flight('light')).toBeGreaterThan(flight('normal') + .04)
  const cargo = createCargo()
  cargo.carry('light')
  let strongest = 0, carried = 0
  for (let t = 0; t < 60; t += dt) {
    const { push } = cargo.step(dt, { speed: 6, yawRate: 0, yaw: 0, accel: 0, bump: 0, knock: 0, bell: false })
    strongest = Math.max(strongest, Math.abs(push))
    carried = Math.max(carried, Math.abs(push))
  }
  expect(strongest).toBeGreaterThan(.3)
  expect(carried).toBeLessThanOrEqual(.5)
  // A touch of the handlebar now and then keeps it on its lane.
  const r = ride('light')
  let widest = 0
  for (let t = 0; t < 40; t += dt) {
    const off = r.pose.x + r.pose.yaw * 3
    r.go(dt * .9, { throttle: 1, steer: Math.abs(off) > .35 ? -Math.sign(off) * .3 : 0 })
    if (t > 3) widest = Math.max(widest, Math.abs(r.pose.x))
  }
  expect(widest).toBeLessThan(1.4)
})

it('alive: a gentle tug every six to ten seconds, and five quiet ones after the bell', () => {
  const cargo = createCargo(dice(5)), going = { speed: 5, yawRate: 0, yaw: 0, accel: 0, bump: 0, knock: 0, bell: false }
  cargo.carry('alive')
  const starts: number[] = [], angles: number[] = []
  let was = false, angle = 0, length = 0
  for (let t = 0; t < 120; t += dt) {
    const { yaw } = cargo.step(dt, going), tug = Math.abs(yaw) > 1e-9
    if (tug && !was) { starts.push(t); angle = length = 0 }
    if (tug) { angle += yaw * dt; length += dt }
    if (!tug && was) { angles.push(Math.abs(angle)); expect(length).toBeCloseTo(1, 1) }
    was = tug
  }
  const gaps = starts.slice(1).map((t, i) => t - starts[i]!)
  expect(gaps.length).toBeGreaterThan(10)
  expect(Math.min(...gaps)).toBeGreaterThan(5.9)
  expect(Math.max(...gaps)).toBeLessThan(10.1)
  // Enough to laugh about, not enough to end up in the ditch: under twenty degrees.
  expect(Math.max(...angles)).toBeLessThan(.35)
  expect(Math.min(...angles)).toBeGreaterThan(.15)
  for (let round = 0; round < 12; round++) {
    cargo.step(dt, { ...going, bell: true })
    expect(cargo.feedback(5).state).toBe('calm')
    for (let t = 0; t < 4.9; t += dt) expect(cargo.step(dt, going).yaw).toBe(0)
  }
})

it('liquid: swings every 1.2 s, dies down in three, and piles up with every zigzag', () => {
  const cargo = createCargo(), rest = { speed: 6, yawRate: 0, yaw: 0, accel: 0, bump: 0, knock: 0, bell: false }
  cargo.carry('liquid')
  for (let t = 0; t < 1; t += dt) cargo.step(dt, { ...rest, yawRate: 1.6 })
  const zeros: number[] = []
  let last = cargo.pose.slosh, peak = 0, late = 0
  for (let t = 0; t < 5; t += dt) {
    cargo.step(dt, rest)
    const now = cargo.pose.slosh
    if (t < 3 && Math.sign(now) !== Math.sign(last)) zeros.push(t)
    if (t < .6) peak = Math.max(peak, Math.abs(now))
    if (t > 3) late = Math.max(late, Math.abs(now))
    last = now
  }
  expect((zeros[2]! - zeros[0]!)).toBeCloseTo(1.2, 1)
  // It keeps on pushing once the corner is over.
  expect(peak).toBeGreaterThan(.2)
  expect(late).toBeLessThan(peak * .1)
  const zigzag = (pause: number) => {
    const r = ride('liquid', flat, 6)
    for (let k = 0; k < 7; k++) { r.go(.6, { throttle: 1, steer: k % 2 ? -1 : 1 }); if (pause) r.go(pause, push) }
    return r.states.has('wild')
  }
  expect(zigzag(0)).toBe(true)
  expect(zigzag(3)).toBe(false)
})

it('wide: 0.8 m on each side catch what is near, and the lines warn before getting there', () => {
  // Two walls with a gap in the middle, ten metres ahead.
  const gate = (half: number): Terrain => {
    const free = (p: Point, r: number) => Math.abs(p.z + 11) > 1 + r || Math.abs(p.x) < half - r
    return {
      ...flat,
      resolve(from, to, r) {
        const n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / .05))
        let at = from
        for (let i = 1; i <= n; i++) { const next = { x: from.x + (to.x - from.x) * i / n, z: from.z + (to.z - from.z) * i / n }; if (!free(next, r)) return { position: at, blocked: true }; at = next }
        return { position: to, blocked: false }
      },
    }
  }
  const through = ride('wide', gate(1.2)), tight = ride('wide', gate(.7)), narrow = ride('normal', gate(.7))
  through.go(6, push)
  expect(through.pose.z).toBeLessThan(-14)
  expect(through.states.has('tight')).toBe(false)
  narrow.go(6, push)
  expect(narrow.pose.z).toBeLessThan(-14)
  let warned: number | undefined
  for (let t = 0; t < 6; t += dt) { tight.go(dt * .9, push); if (tight.driver.feedback!.cargo!.state === 'tight') warned ??= tight.pose.z }
  expect(tight.pose.z).toBeGreaterThan(-11)
  expect(warned).toBeGreaterThan(-5.5)
  expect(loads.wide.reach).toBe(.8)
})

it('tall: rocks sixty per cent more at walking pace, steady at speed, with wider turns', () => {
  const rocking = (speed: number, unsteady: number) => {
    const balance = createBalance(speed)
    let sum = 0
    for (let t = 0; t < 12; t += dt) sum += Math.abs(balance.step(dt, speed, 0, 'trail', 0, t * 5, .7, 0, unsteady).roll)
    return sum
  }
  expect(rocking(2, loads.tall.unsteady)).toBeGreaterThan(rocking(2, 1) * 1.55)
  expect(rocking(6, loads.tall.unsteady)).toBeCloseTo(rocking(6, 1), 5)
  const turned = (kind: CargoKind) => ride(kind, flat, 6).go(1.5, { throttle: 1, steer: 1 }).yaw
  expect(turned('normal') / turned('tall')).toBeCloseTo(1.15, 1)
})

it('tall: rides the same whatever it looks like, and is handed over as it looks', () => {
  const size = (how?: { look: 'lanterns' }) => {
    const tall = ride('tall')
    tall.driver.carry('tall', how)
    const end = tall.go(4, t => ({ throttle: 1, steer: Math.sin(t) }))
    return { end, box: new Box3().setFromObject(tall.driver.unload()).getSize(new Vector3()) }
  }
  const parcels = size(), lanterns = size({ look: 'lanterns' })
  expect(lanterns.end).toEqual(parcels.end)
  // Long and thin.
  expect(lanterns.box.y).toBeGreaterThan(1.45)
  expect(lanterns.box.y).toBeLessThan(1.8)
  expect(lanterns.box.x).toBeLessThan(lanterns.box.y * .55)
  // The next load is an ordinary one again.
  const { driver } = ride('tall')
  driver.carry('tall', { look: 'lanterns' })
  driver.carry('tall')
  expect(new Box3().setFromObject(driver.unload()).getSize(new Vector3()).y).toBeLessThan(1.4)
})
