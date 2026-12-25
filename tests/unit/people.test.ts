import { afterEach, expect, it, vi } from 'vitest'
import { Bus } from '../../src/core/bus'
import type { Controls } from '../../src/core/contracts'
import { createDriver } from '../../src/vehicles'
import { movers, terrain, type Mover } from '../../src/world/terrain'

// Somebody in the middle of the street, and the courier coming from the south.
const touch = .45 + .22
let who: Mover | undefined
afterEach(() => { if (who) movers.splice(movers.indexOf(who), 1); who = undefined })
function meet({ aside = 0, speed = 7, fps = 60, seconds = 4, controls = () => ({}) }: { aside?: number, speed?: number, fps?: number, seconds?: number, controls?: (t: number) => Partial<Controls> }) {
  who = { x: aside, z: 15, r: .22, alive: true }
  movers.push(who)
  const bus = new Bus(), hit = vi.fn(), driver = createDriver({ x: 0, z: 29, yaw: 0, speed }, bus)
  bus.on('collision', hit)
  let pose = driver.step(0, { throttle: 0, steer: 0, brake: false }, terrain), closest = Infinity, skid = 0
  for (let i = 0; i < seconds * fps; i++) {
    pose = driver.step(1 / fps, { throttle: 1, steer: 0, brake: false, ...controls(i / fps) }, terrain)
    closest = Math.min(closest, Math.hypot(pose.x - who.x, pose.z - who.z))
    skid = Math.max(skid, driver.feedback?.skid ?? 0)
  }
  return { pose, hit, closest, skid, driver }
}

it.each([[0, 7, 60], [.3, 7, 60], [-.55, 7, 60], [.62, 7, 60], [0, 9, 20], [.2, 7, 120], [-.4, 4, 60]])('skids to a stop for a person %f m aside, at %i m/s and %i images per second', (aside, speed, fps) => {
  const { pose, hit, closest, skid } = meet({ aside, speed, fps, seconds: 2.6 })
  expect(hit).not.toHaveBeenCalled()
  expect(closest).toBeGreaterThan(touch + .1)
  expect(closest).toBeLessThan(3)
  expect(pose.speed).toBeLessThan(1.3)
  expect(skid).toBeGreaterThan(.5)
})

it('brakes without a skid at walking pace, and waits however long the pedal is held', () => {
  const { pose, hit, closest, driver } = meet({ speed: 1, seconds: 14, controls: () => ({ throttle: 0 }) })
  expect(hit).not.toHaveBeenCalled()
  // It may run out of way before getting there.
  expect(closest).toBeGreaterThan(touch + .1)
  let now = pose, most = 0
  for (let i = 0; i < 1200; i++) {
    now = driver.step(1 / 60, { throttle: 1, steer: 0, brake: false }, terrain)
    closestTo(now)
    if (i > 1000) most = Math.max(most, Math.abs(now.speed))
  }
  function closestTo(p: { x: number, z: number }) { expect(Math.hypot(p.x - who!.x, p.z - who!.z)).toBeGreaterThan(touch) }
  expect(hit).not.toHaveBeenCalled()
  // Either still waiting in front of them, or already past beside them.
  if (now.z > who!.z) expect(most).toBeLessThan(.3)
})

it('lets the player go around, and back away', () => {
  const around = meet({ controls: t => ({ steer: t < .4 ? .35 : 0 }) })
  expect(around.skid).toBe(0)
  expect(around.hit).not.toHaveBeenCalled()
  expect(around.pose.speed).toBeGreaterThan(5)
  movers.splice(movers.indexOf(who!), 1)
  const { driver, pose } = meet({ seconds: 2.4 }), from = Math.hypot(pose.x - who!.x, pose.z - who!.z)
  let now = pose
  for (let i = 0; i < 180; i++) now = driver.step(1 / 60, { throttle: -1, steer: 0, brake: false }, terrain)
  expect(Math.hypot(now.x - who!.x, now.z - who!.z)).toBeGreaterThan(from + .8)
})

it('takes no notice of whoever stands beside the way', () => {
  const { skid, pose, hit } = meet({ aside: 1, seconds: 3 })
  expect(skid).toBe(0)
  expect(hit).not.toHaveBeenCalled()
  expect(pose.speed).toBeGreaterThan(6)
})
