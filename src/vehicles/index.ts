import { Quaternion, Vector3 } from 'three'
import type { Bus } from '../core/bus'
import type { Controls, DriveFeedback, Driver, Point, Pose, Terrain, Vehicle } from '../core/contracts'
import { createBalance } from './balance'
import { contact, halfWheelbase } from './contact'
import { dismount, walking } from './foot'
import { createMotion, turnRate as swerve } from './motion'
import { createModel } from './model'
import { createSuspension } from './suspension'

const walkSpeed = 1.7, runSpeed = 4.6, turnRate = 2.8, reach = 2.2, duration = 1.1
// Small lumps along the path, felt by the rear wheel after the front one.
const grain = (at: number) => Math.sin(at * 5.3) * .6 + Math.sin(at * 9.7) * .4
const still: Controls = { throttle: 0, steer: 0, brake: false }

export function createDriver(vehicle: Vehicle, pose: Pose, bus: Bus): Driver {
  const bike = vehicle === 'bike'
  let motion = createMotion(vehicle)
  let feedback: DriveFeedback = { effort: 0, braking: false }
  const { model, body, rider, kickstand, animate, stance } = createModel(bike)
  let { x, z, yaw, speed } = pose
  const balance = bike ? createBalance(speed) : undefined
  let drift = 0
  let travelled = 0
  let slide = 0
  // Stopping by itself in front of an edge: where the tail goes and the speed it started from.
  let saving: { swing: number, from: number } | undefined
  let rest = 0, tilt = 0, scraping = false, struck = false
  let bank: number | undefined, bankRate = 0
  let clearDistance = Infinity
  const radius = bike ? .34 : .25
  const suspension = createSuspension(bike)
  let seat = stance
  // On foot: 'off' and 'on' are the short movements between the saddle and the ground.
  let mode: 'ride' | 'off' | 'foot' | 'approach' | 'on' = 'ride'
  let progress = 0, side: -1 | 1 = -1, gait = 0, step = 0, time = 0, pace = 0
  const walker = { x, z, yaw }
  const focus = new Vector3()
  const spot = () => new Vector3(side * .62, 0, .08)
  const beside = (s: number): Point => ({ x: x + s * .62 * Math.cos(yaw), z: z + s * .62 * Math.sin(yaw) })
  model.position.set(x, 0, z)
  model.rotation.y = -yaw
  focus.copy(model.position)

  // How far the middle of the bike moves when the tail swings around the front wheel.
  const tail = (): Point => ({
    x: halfWheelbase * (Math.sin(yaw) - Math.sin(yaw + slide)),
    z: -halfWheelbase * (Math.cos(yaw) - Math.cos(yaw + slide)),
  })

  // Riding straight at a wall, a railing or the shore, the rider locks the rear wheel in time.
  // Steering clear or braking first leaves the decision to the player. Returns the braking, in m/s².
  function brace(dt: number, { steer, brake }: Controls, world: Terrain) {
    rest = Math.max(0, rest - dt)
    if (!world.ahead || brake || speed < (saving ? .1 : 3)) {
      if (!saving || brake) { saving = undefined; return 0 }
      return 6
    }
    const start = bike ? 8.5 : 11, margin = .7
    const bend = steer * swerve(bike, speed) / speed
    const edge = world.ahead({ x, z }, yaw, bend, speed ** 2 / (2 * start) + margin + .4, vehicle)
    if (!edge || Math.abs(edge.turn) < .75) { saving = undefined; return 0 }
    const needed = speed ** 2 / (2 * Math.max(.05, edge.distance - margin))
    if (!saving && needed < start) return 0
    saving ??= { swing: Math.max(-1.25, Math.min(1.25, edge.turn)), from: speed }
    return Math.max(4, Math.min(16, needed))
  }

  // Contact takes away the speed that went into the edge and lets the rest run along it.
  function touch(dt: number, before: number, heading: number, at: Point, world: Terrain, hit: (speed: number) => void) {
    const feel = .6, sign = Math.sign(before), ux = Math.sin(heading) * sign, uz = -Math.cos(heading) * sign
    const far = world.resolve(at, { x: at.x + ux * feel, z: at.z + uz * feel }, .45, vehicle).position
    const mx = far.x - at.x, mz = far.z - at.z
    const along = Math.max(0, Math.min(1, (mx * ux + mz * uz) / feel)), angle = Math.acos(Math.min(1, Math.sqrt(along)))
    const pace = Math.abs(before), into = pace * Math.sin(angle)
    if (into > .9 && !struck) {
      struck = true
      hit(into)
    }
    if (angle > .6) {
      motion.cutPower()
      feedback = { effort: 0, braking: true }
    }
    const fresh = !scraping
    scraping = true
    if (along < .03) {
      // Straight into it: a foot down and a breath.
      if (pace > 1) rest = .4
      return 0
    }
    // The front wheel gives way towards the open side.
    if (angle < 1.1) yaw += Math.atan2(ux * mz - uz * mx, ux * mx + uz * mz) * (1 - Math.exp(-9 * dt))
    const left = fresh ? Math.max(0, Math.cos(angle) - .2 * Math.sin(angle)) : Math.exp(-8 * (1 - Math.cos(angle)) * dt)
    return sign * pace * left
  }

  function ride(dt: number, controls: Controls, world: Terrain): Pose {
    const start = contact(world, { x, z }, yaw, radius)
    const hold = dt > 0 ? brace(dt, controls, world) : 0
    const move = motion.advance(dt, speed, hold || rest > 0 ? { ...controls, throttle: 0 } : controls, world.surface({ x, z }), start.grade, hold)
    feedback = { effort: move.effort, braking: move.braking, ...(move.flow ? { flow: move.flow } : {}) }
    const accel = dt > 0 ? (move.speed - speed) / dt : 0
    let knock = 0
    // Water holds the wheels back, the deeper the more.
    speed = move.speed * Math.exp(-3.4 * Math.min(.5, world.wade?.({ x, z }) ?? 0) * dt)
    const turn = move.turn + (move.distance ? drift * dt : 0)
    // Locking the rear wheel in a corner swings the tail out. Whatever angle it gained
    // stays as heading once it grips again.
    const pace = Math.abs(move.speed)
    const skid = saving ? Math.min(1, pace / 3) : bike && move.braking && move.speed > 2 ? Math.min(1, (pace - 2) / 3.5) : 0
    if (saving) {
      // The tail comes round as the speed goes, and the rider leans back from the edge.
      const done = 1 - (pace / saving.from) ** 2
      slide += (saving.swing * done * done * (3 - 2 * done) - slide) * (1 - Math.exp(-14 * dt))
      if (pace < .1) {
        saving = undefined
        rest = .4
      }
    } else if (skid) slide += (Math.sqrt(skid) * move.steering * .62 - slide) * (1 - Math.exp(-9 * dt))
    else {
      const regained = slide * (1 - Math.exp(-7 * dt))
      const before = tail()
      slide -= regained
      yaw += regained
      // The bike stays where the skid left it while its heading catches up.
      const after = tail(), to = { x: x + before.x - after.x, z: z + before.z - after.z }
      if (Math.abs(regained) > 1e-5) ({ x, z } = world.resolve({ x, z }, to, .45, vehicle).position)
    }
    tilt += (-Math.sin(slide) * (bike ? .34 : .2) * (saving ? Math.min(1, pace / 2.5) : 0) - tilt) * (1 - Math.exp(-9 * dt))
    const heading = yaw + turn / 2
    yaw += turn
    const dx = Math.sin(heading) * move.distance
    const dz = -Math.cos(heading) * move.distance
    const from = { x, z }
    if (move.distance) {
      let result = world.resolve(from, { x: x + dx, z: z + dz }, .45, vehicle)
      const blocked = result.blocked
      if (blocked) {
        // Preserve terrain-provided sliding. Try axis sweeps only on full rejection.
        if (result.position.x === x && result.position.z === z) {
          const axes = [{ x: x + dx, z }, { x, z: z + dz }]
          if (Math.abs(dz) > Math.abs(dx)) axes.reverse()
          for (const to of axes) {
            if (Math.hypot(to.x - x, to.z - z) < .05 * Math.abs(move.distance)) continue
            const slide = world.resolve(from, to, .45, vehicle)
            if (!slide.blocked) {
              result = slide
              break
            }
          }
        }
        speed = touch(dt, move.speed, heading, result.position, world, hit => {
          const lateral = (x + dx - result.position.x) * Math.cos(heading)
            + (z + dz - result.position.z) * Math.sin(heading)
          balance?.hit(hit, Math.abs(lateral) > .001 ? lateral : 0)
          knock = Math.min(1, hit / 6)
          bus.emit('collision', result.position)
        })
      }
      // Shorter steps after braking can inch closer to the same boundary.
      clearDistance = blocked ? 0 : clearDistance + Math.hypot(dx, dz)
      if (clearDistance >= .2) struck = scraping = false
      x = result.position.x
      z = result.position.z
    }
    const ground = move.distance || move.turn ? contact(world, { x, z }, yaw, radius) : start
    const surface = world.surface({ x, z })
    travelled += move.distance
    const rough = Math.min(1, Math.abs(speed)) * (surface === 'offroad' ? .012 : surface === 'trail' ? .007 : .001)
    const ride = suspension.step(dt, ground.front, ground.rear, {
      accel, knock, rough: [rough * grain(travelled + halfWheelbase), rough * grain(travelled - halfWheelbase)],
    })
    // Knocking into a step costs some speed, but never stops or reverses the vehicle.
    if (ride.bump > .015) speed -= Math.sign(speed) * Math.min(Math.abs(speed) * .25, ride.bump * 3)
    const thump = Math.min(1, Math.max(ride.bump - .015, 0) * 14 * Math.min(1, pace / 4) + knock)
    feedback = { ...feedback, surface, grade: ground.grade, ...(skid ? { skid } : {}), ...(thump > .05 ? { bump: thump } : {}) }
    // The tail swings around the front wheel.
    const swung = tail()
    model.position.set(x + swung.x, ride.height, z + swung.z)
    // Two wheels stay close to upright on a side slope, whatever facet of the ground is below.
    const side = ground.bank * .3
    bank ??= side
    for (let i = 0; i < 4; i++) {
      bankRate += ((side - bank) * 64 - 16 * bankRate) * dt / 4
      bank += bankRate * dt / 4
    }
    model.rotation.set(ride.pitch, -yaw - slide, bank + tilt, 'YXZ')
    const slopeSide = Math.abs(ground.bank) > .055 ? Math.sign(ground.bank) : 0
    const state = balance?.step(dt, speed, move.steering, surface, ride.bump, move.phase, feedback.effort, slopeSide)
    drift = state?.drift ?? 0
    seat = animate(dt, speed, move.steering, move.phase, feedback,
      (x - from.x) * Math.sin(heading) - (z - from.z) * Math.cos(heading), ride.sag, state && { ...state, ...move.scoot }, world, ride.travel)
    focus.copy(model.position)
    return { x, z, yaw, speed }
  }

  // Place the standing rider anywhere in the world while remaining a child of the vehicle.
  function stand(world: Terrain) {
    const position = new Vector3(walker.x, world.height(walker), walker.z)
    focus.copy(position)
    model.updateMatrixWorld()
    rider.group.position.copy(model.worldToLocal(position))
    rider.group.quaternion.copy(model.quaternion).invert()
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -walker.yaw))
    rider.walk(walking(step, gait, time), step, gait, time)
  }

  function stroll(dt: number, controls: Controls, world: Terrain) {
    walker.yaw += controls.steer * turnRate * dt
    const top = controls.run ? runSpeed : walkSpeed
    const target = controls.brake ? 0 : controls.throttle * (controls.throttle < 0 ? walkSpeed * .6 : top)
    pace += (target - pace) * (1 - Math.exp(-9 * dt))
    if (Math.abs(pace) < .02) pace = 0
    const distance = pace * dt
    if (distance) {
      const to = { x: walker.x + Math.sin(walker.yaw) * distance, z: walker.z - Math.cos(walker.yaw) * distance }
      const result = world.resolve(walker, to, .3, 'bike')
      const moved = Math.hypot(result.position.x - walker.x, result.position.z - walker.z)
      if (moved < 1e-6) pace = 0
      walker.x = result.position.x
      walker.z = result.position.z
      // Half a cycle per stride, matched to the reach of the clips.
      step += Math.sign(distance) * moved * Math.PI / (.87 + .45 * Math.max(0, gait - 1))
    }
    const speed = Math.abs(pace)
    const effort = speed <= walkSpeed ? speed / walkSpeed : 1 + (speed - walkSpeed) / (runSpeed - walkSpeed)
    // Turning on the spot still moves the feet.
    const aim = Math.max(effort, controls.steer ? .35 : 0)
    if (!distance && controls.steer) step += dt * 5
    gait += (aim - gait) * (1 - Math.exp(-10 * dt))
  }

  return {
    model,
    focus,
    get onFoot() { return mode !== 'ride' },
    get feedback() { return feedback },
    step(dt, controls, world) {
      time += dt
      if (mode === 'ride') {
        if (bike || !controls.dismount || Math.abs(speed) > 2.5) return ride(dt, controls, world)
        // Settle the vehicle before stepping down on whichever side is free.
        speed = 0
        ride(0, { ...still, brake: true }, world)
        motion = createMotion(vehicle)
        const free = ([-1, 1] as const).find(s => !world.resolve({ x, z }, beside(s), .3, 'bike').blocked)
        side = free ?? -1
        Object.assign(walker, free ? beside(free) : { x, z }, { yaw })
        mode = 'off'
        kickstand.visible = true
        progress = 0
        gait = pace = 0
      }
      feedback = { effort: 0, braking: false, surface: world.surface(walker), grade: 0, foot: 'away' }
      if (mode === 'off' || mode === 'on') {
        progress = Math.min(1, progress + dt / duration)
        const t = mode === 'off' ? progress : 1 - progress
        rider.group.position.set(0, 0, 0)
        rider.group.rotation.set(0, 0, 0)
        rider.ride(dismount(seat, spot(), side, t))
        body.rotation.z = -side * .09 * t
        focus.copy(model.position)
        if (progress === 1) {
          if (mode === 'off') {
            mode = 'foot'
            stand(world)
          } else {
            mode = 'ride'
            kickstand.visible = false
            body.rotation.z = 0
            return ride(0, still, world)
          }
        }
        return { x: walker.x, z: walker.z, yaw, speed: 0 }
      }
      if (mode === 'approach') {
        // Walk the last metre to the saddle side before swinging a leg over.
        const goal = beside(side)
        const dx = goal.x - walker.x, dz = goal.z - walker.z, far = Math.hypot(dx, dz)
        const move = Math.min(far, walkSpeed * dt)
        if (far > .04) {
          walker.x += dx / far * move
          walker.z += dz / far * move
          walker.yaw = Math.atan2(dx, -dz)
          gait = 1
          step += move * Math.PI / .87
        } else {
          Object.assign(walker, goal, { yaw })
          mode = 'on'
          progress = 0
          gait = 0
        }
      } else {
        stroll(dt, controls, world)
        const near = Math.hypot(walker.x - x, walker.z - z) <= reach
        if (near) feedback = { ...feedback, foot: 'near' }
        if (near && controls.dismount) {
          // Signed distance to the right of the vehicle picks the closer side.
          side = (walker.x - x) * Math.cos(yaw) + (walker.z - z) * Math.sin(yaw) > 0 ? 1 : -1
          mode = 'approach'
          pace = 0
        }
      }
      stand(world)
      return { x: walker.x, z: walker.z, yaw: walker.yaw, speed: pace }
    },
  }
}
