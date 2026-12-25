import { expect, it, vi } from 'vitest'
import { Bus } from '../../src/core/bus'
import { createDriver } from '../../src/vehicles'
import { generator } from '../../src/world/growth'
import { highways } from '../../src/world/roads'
import { terrain } from '../../src/world/terrain'
import { createTraffic } from '../../src/world/traffic'

const circuit = highways[0]!, step = circuit.points[1]!.s
// On the right-hand lane, `s` metres along the circuit.
const lane = (s: number) => {
  const i = Math.round(s / step), a = circuit.points[i - 1]!, b = circuit.points[i + 1]!, l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l
  return { x: circuit.points[i]!.x - uz * 2.2, z: circuit.points[i]!.z + ux * 2.2, yaw: Math.atan2(ux, -uz) }
}

// The whole thing on the real road, pedalling all the time and keeping to the lane.
it.each([[0, 'only pedalling'], [1, 'hopping now and then']])('the lorry goes past and takes the rider along in its shelter, %d: %s', hops => {
  const traffic = createTraffic(0, 0, generator(2), ['truck']), truck = traffic.cars[0]!, dt = 1 / 30
  const begin = lane(1330), bus = new Bus(), knocks = vi.fn(), driver = createDriver({ ...begin, speed: 0 }, bus)
  bus.on('collision', knocks)
  driver.step(0, { throttle: 0, steer: 0, brake: false }, terrain)
  let pose = { ...begin, speed: 0 }, s = 1330, sheltered = 0, run = 0, best = 0, alone = 0, distance = 0, worst = 0, high = 0, touching = 0, sink = 0
  try {
    for (let t = 0; t < 150 && s < 2200; t += dt) {
      const away = (at: number) => { const p = circuit.points[Math.round(at / step)]!; return Math.hypot(p.x - pose.x, p.z - pose.z) }
      while (away(s + step) < away(s)) s += step
      const goal = lane(s + 7), turn = Math.atan2(goal.x - pose.x, pose.z - goal.z) - pose.yaw, before = pose, focus = driver.focus.clone()
      const beat = Math.floor(t / dt) % 90, draft = driver.feedback?.draft ?? 0
      driver.tow(traffic.anchor(driver.focus, false))
      driver.draft(traffic.shelter(driver.focus))
      pose = driver.step(dt, { throttle: 1, steer: Math.max(-1, Math.min(1, 2 * Math.atan2(Math.sin(turn), Math.cos(turn)))), brake: false, ...(hops && draft ? { crouch: beat < 14, hop: beat === 14 } : {}) }, terrain) as typeof pose
      if (draft === 1) { sheltered += dt; run += dt; best = Math.max(best, run); if (run > 3) distance += pose.speed * dt } else run = 0
      if (!draft && t < 20) alone = Math.max(alone, pose.speed)
      if (draft) high = Math.max(high, driver.feedback!.air ?? 0)
      worst = Math.max(worst, Math.hypot(pose.x - before.x, pose.z - before.z) - Math.max(1, pose.speed, before.speed) * dt)
      sink = Math.max(sink, terrain.height(pose) - driver.focus.y, Math.abs(driver.focus.y - focus.y) - .35)
      traffic.update(dt, driver.focus, 0)
      if (truck.body.some(b => Math.hypot(b.x - pose.x, b.z - pose.z) < b.r + .4)) touching++
    }
  } finally { traffic.dispose() }
  // Half a minute of company at least, faster than anybody goes alone.
  expect(best).toBeGreaterThan(30)
  expect(alone).toBeLessThan(8.3)
  expect(distance / (sheltered - 3)).toBeGreaterThan(8)
  if (hops) expect(high).toBeGreaterThan(.3)
  expect({ touching, knocks: knocks.mock.calls.length }).toEqual({ touching: 0, knocks: 0 })
  expect(worst).toBeLessThan(.05)
  expect(sink).toBeLessThan(.2)
}, 60000)
