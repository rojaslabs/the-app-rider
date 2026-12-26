import { expect, it } from 'vitest'
import { clockFront, createIslandLife, fountainSpot, marketSpot } from './islandLife'

const flat = { height: () => 2.2 }

it('keeps the clock tower hands synced with the hour and brings out the automaton on bell or hour change', () => {
  const life = createIslandLife(flat, true, () => .5)
  // 3:15 -> minute hand at -pi/2, hour hand at -(3.25/12)*2pi
  life.update(.05, 1, { x: 0, z: 0, yaw: 0, speed: 0 }, 3.25, 0, 0, false)
  expect(life.state.minuteZ).toBeCloseTo(-Math.PI / 2, 4)
  expect(life.state.hourZ).toBeCloseTo(-3.25 / 12 * Math.PI * 2, 4)
  expect(life.state.automatonOut).toBe(false)

  // Ringing the bike bell in front of the Clock Tower triggers the carillon and opens the balcony doors.
  const hit = life.update(.05, 1.05, { x: clockFront.x, z: clockFront.z + 6, yaw: 0, speed: 0 }, 3.25, 0, 0, true)
  expect(hit.carillon).toBe(true)
  for (let i = 0; i < 12; i++) life.update(.05, 1.1 + i * .05, { x: clockFront.x, z: clockFront.z + 6, yaw: 0, speed: 0 }, 3.25, 0, 0, false)
  expect(life.state.automatonOut).toBe(true)
  expect(life.state.doorOpen).toBeGreaterThan(1)

  // After ~5 seconds the automaton retreats and the doors close again.
  for (let i = 0; i < 100; i++) life.update(.05, 2 + i * .05, { x: clockFront.x, z: clockFront.z + 6, yaw: 0, speed: 0 }, 3.25, 0, 0, false)
  expect(life.state.automatonOut).toBe(false)
  expect(life.state.doorOpen).toBeLessThan(.05)

  // Natural hour rollover brings out the automaton without re-firing the bell carillon cue.
  life.update(.05, 7, { x: 0, z: 0, yaw: 0, speed: 0 }, 3.99, 0, 0, false)
  const rollover = life.update(.05, 7.05, { x: 0, z: 0, yaw: 0, speed: 0 }, 4.01, 0, 0, false)
  expect(rollover.carillon).toBe(false)
  for (let i = 0; i < 10; i++) life.update(.05, 7.1 + i * .05, { x: 0, z: 0, yaw: 0, speed: 0 }, 4.01, 0, 0, false)
  expect(life.state.automatonOut).toBe(true)
})

it('illuminates the plaza fountain at night or in the rain, and splashes when riding or jumping beside it', () => {
  const life = createIslandLife(flat, true, () => .5)
  life.update(.05, 1, { x: 0, z: 0, yaw: 0, speed: 0 }, 12, 0, 0, false)
  expect(life.state.fountainGlow).toBe(0)

  life.update(.05, 1.1, { x: 0, z: 0, yaw: 0, speed: 0 }, 12, 0, .9, false)
  expect(life.state.fountainGlow).toBeGreaterThan(.2)

  life.update(.05, 1.2, { x: 0, z: 0, yaw: 0, speed: 0 }, 22, 1, 0, false)
  expect(life.state.fountainGlow).toBeGreaterThan(.35)
  expect(life.state.bonfireLit).toBe(true)

  // Riding calmly past the fountain does not trigger an explosion of droplets.
  const calm = life.update(.05, 1.3, { x: fountainSpot.x + 5, z: fountainSpot.z, yaw: 0, speed: 5 }, 12, 0, 0, false)
  expect(calm.fountainSplash).toBe(0)

  // Landing a hop right beside the rim triggers a brief, cooldown-limited splash.
  const splash = life.update(.05, 1.35, { x: fountainSpot.x + 4.8, z: fountainSpot.z, yaw: 0, speed: 4, landed: .8 }, 12, 0, 0, false)
  expect(splash.fountainSplash).toBeGreaterThan(.3)
  const repeat = life.update(.05, 1.4, { x: fountainSpot.x + 4.8, z: fountainSpot.z, yaw: 0, speed: 4, landed: .8 }, 12, 0, 0, false)
  expect(repeat.fountainSplash).toBe(0)

  // When the fountain is very close to the rider or stands between camera and rider, droplets fade out cleanly.
  for (let i = 0; i < 15; i++) life.update(.05, 2 + i * .05, { x: fountainSpot.x + 4.6, z: fountainSpot.z, yaw: 0, speed: 0 }, 12, 0, 0, false)
  expect(life.state.fountainDrops).toBeLessThan(.05)
  for (let i = 0; i < 15; i++) life.update(.05, 3 + i * .05, { x: fountainSpot.x + 12, z: fountainSpot.z, yaw: 0, speed: 0 }, 12, 0, 0, false, { x: fountainSpot.x + 16, z: fountainSpot.z })
  expect(life.state.fountainDrops).toBeGreaterThan(.8)
})

it('sways market awnings and garlands with a fabric rustle when riding fast down the aisle', () => {
  const life = createIslandLife(flat, true, () => .5)
  life.update(.05, 1, { x: 0, z: 0, yaw: 0, speed: 0 }, 12, 0, 0, false)
  const calmAwning = life.state.awningPitch
  const calmGarland = life.state.garlandSwing

  let maxRustle = 0
  for (let i = 0; i < 10; i++) {
    const out = life.update(.05, 1 + i * .05, { x: marketSpot.x - 2, z: -231, yaw: 0, speed: 8 }, 12, 0, 0, false)
    maxRustle = Math.max(maxRustle, out.rustle)
  }
  expect(maxRustle).toBeGreaterThan(1)
  expect(Math.abs(life.state.awningPitch - calmAwning)).toBeGreaterThan(.02)
  expect(Math.abs(life.state.garlandSwing - calmGarland)).toBeGreaterThan(.05)
})

it('volleys animated beach balls cleanly over both Playa Brisa nets during daytime', () => {
  const life = createIslandLife(flat, true, () => .5)
  const court = { x: 196, z: -265, yaw: 0, speed: 0 }
  life.update(.05, 0, court, 12, 0, 0, false)
  const atHands = life.state.volleyY
  expect(life.state.volleyVisible).toBe(true)
  life.update(.05, .7, court, 12, 0, 0, false)
  const overNet = life.state.volleyY
  expect(overNet).toBeGreaterThan(atHands + 2)
  life.update(.05, 1.4, court, 12, 0, 0, false)
  expect(life.state.volleyY).toBeCloseTo(atHands, 2)
  life.update(.05, 1.4, court, 22, 1, 0, false)
  expect(life.state.volleyVisible).toBe(false)
})
