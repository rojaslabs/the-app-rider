import { Vector3 } from 'three'
import { expect, it, vi } from 'vitest'
import { Bus } from '../../src/core/bus'
import { createDriver } from '../../src/vehicles'
import { towing } from '../../src/vehicles/tow'
import { hear } from '../../src/audio/places'
import { performers } from '../../src/audio/performers'
import { fleet, type VehicleType } from '../../src/world/fleet'
import { generator } from '../../src/world/growth'
import { highways } from '../../src/world/roads'
import { terrain } from '../../src/world/terrain'
import { createTraffic } from '../../src/world/traffic'

const circuit = highways[0]!, step = circuit.points[1]!.s

it('agrees on how long the rope is', () => {
  expect(towing.rope).toBe(fleet.pickup.tow.rope)
})

it('knows how to play whatever the vehicles let be heard, some sixty metres around', () => {
  const voices = Object.values<VehicleType>(fleet).flatMap(o => o.voice ?? [])
  expect(voices).toContain('icecream')
  for (const id of voices) {
    const row = performers[id]!, at = (x: number) => hear({ x: 0, z: 0, yaw: 0 }, { x, z: 0 }, row).gain
    expect(at(5)).toBe(1)
    expect(at(60)).toBeGreaterThan(.08)
    expect(at(60)).toBeLessThan(.3)
    expect(at(95)).toBe(0)
  }
})

// The whole thing on the real road: up to the Alto del Cóndor, a bell, a rope and the way to the top.
it('comes from behind on the climb, answers the bell, and pulls the rider to the pass', () => {
  const traffic = createTraffic(6, 6, generator(2), ['pickup']), pickup = traffic.cars.find(car => car.special)!
  // On the right-hand lane, `s` metres along the circuit.
  const lane = (s: number) => {
    const i = Math.round(s / step), a = circuit.points[i - 1]!, b = circuit.points[i + 1]!, l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l
    return { x: circuit.points[i]!.x - uz * 2.5, z: circuit.points[i]!.z + ux * 2.5, yaw: Math.atan2(ux, -uz) }
  }
  const begin = lane(1330), bus = new Bus(), knocks = vi.fn(), driver = createDriver({ ...begin, speed: 0 }, bus), hand = new Vector3(), dt = 1 / 30
  bus.on('collision', knocks)
  let pose = { ...begin, speed: 0 }, s = 1330, answers = 0, hauled = 0, fastest = 0, worst = 0, slips = 0, sent = 0
  const steepest = { grade: 0, speed: 0 }
  try {
    for (let t = 0; t < 120 && s < 1745; t += dt) {
      while (Math.hypot(circuit.points[Math.round(s / step) + 1]!.x - pose.x, circuit.points[Math.round(s / step) + 1]!.z - pose.z) < Math.hypot(circuit.points[Math.round(s / step)]!.x - pose.x, circuit.points[Math.round(s / step)]!.z - pose.z)) s += step
      const held = driver.feedback?.towed === true, tail = traffic.anchor(driver.focus, held), before = pose, place = pickup.model.position.clone()
      const away = Math.hypot(place.x - pose.x, place.z - pose.z)
      const front = tail && (tail.x - pose.x) * Math.sin(pose.yaw) - (tail.z - pose.z) * Math.cos(pose.yaw) > 0
      const goal = front ? { x: tail.x - Math.sin(tail.yaw) * 1.6, z: tail.z + Math.cos(tail.yaw) * 1.6 } : lane(s + 7)
      const turn = Math.atan2(goal.x - pose.x, pose.z - goal.z) - pose.yaw, off = Math.atan2(Math.sin(turn), Math.cos(turn))
      driver.tow(tail)
      const fast = front && pose.speed > tail.speed + 2
      pose = driver.step(dt, { throttle: fast ? 0 : 1, steer: held ? 0 : Math.max(-1, Math.min(1, 2 * off)), brake: false, grab: driver.feedback?.towed !== undefined }, terrain) as typeof pose
      const { towed, effort, grade = 0 } = driver.feedback!
      if (away < 20 && !answers && traffic.hail(driver.focus) === 'toot') answers++
      if (held && !towed) slips++
      if (towed) {
        hauled += dt
        expect(effort).toBe(0)
        fastest = Math.max(fastest, pose.speed)
        if (hauled > 6 && grade > steepest.grade) Object.assign(steepest, { grade, speed: pose.speed })
      }
      worst = Math.max(worst, Math.hypot(pose.x - before.x, pose.z - before.z) - Math.max(1, pose.speed, before.speed) * dt)
      driver.model.getObjectByName('grip')!.getWorldPosition(hand)
      traffic.update(dt, driver.focus, 0, towed ? hand : undefined)
      if (towed && pickup.model.position.distanceTo(place) > 1) sent++
    }
  } finally { traffic.dispose() }
  expect(answers).toBe(1)
  expect(s).toBeGreaterThan(1740)
  expect(hauled).toBeGreaterThan(8)
  expect(fastest).toBeGreaterThan(9)
  expect(steepest.speed).toBeGreaterThanOrEqual(9)
  expect({ slips, sent, knocks: knocks.mock.calls.length }).toEqual({ slips: 0, sent: 0, knocks: 0 })
  expect(worst).toBeLessThan(.05)
})
