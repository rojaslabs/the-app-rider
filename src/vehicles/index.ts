import { Vector3 } from 'three'
import type { Bus } from '../core/bus'
import type { Controls, DriveFeedback, Driver, Point, Pose, Terrain } from '../core/contracts'
import { createBalance } from './balance'
import { createCargo, type Pull } from './cargo'
import { contact, halfWheelbase } from './contact'
import { createDraft, type Still } from './draft'
import { createGuides } from './guides'
import { createHop, hopping } from './hop'
import { createMotion, turnRate as swerve } from './motion'
import { createModel } from './model'
import { createStreaks } from './streaks'
import { createSuspension } from './suspension'
import { createTow, towing } from './tow'

const radius = .34 // of the wheels
const jolted = .35 // how hard a gate knocks on the wheels, 0..1
const lean = .09 // towards the outside of a rope, in radians per metre off the wake
const hardest = 7 // sideways push of a hard turn, in m/s²
// Small lumps along the path, felt by the rear wheel after the front one.
const grain = (at: number) => Math.sin(at * 5.3) * .6 + Math.sin(at * 9.7) * .4

export function createDriver(pose: Pose, bus: Bus): Driver {
  const motion = createMotion()
  let feedback: DriveFeedback = { effort: 0, braking: false }
  const { model, animate, show, take, light, paint } = createModel()
  const cargo = createCargo(), guides = createGuides(), tow = createTow(), draft = createDraft(), streaks = createStreaks()
  let pulling: Pull = { yaw: 0, push: 0 }, caught = false
  model.add(guides.mesh, streaks.mesh)
  let { x, z, yaw, speed } = pose
  const balance = createBalance(speed)
  let drift = 0
  let travelled = 0, ridden = 0
  let slide = 0
  // Stopping by itself in front of an edge: where the tail goes and the speed it started from.
  let saving: { swing: number, from: number } | undefined
  let rest = 0, tilt = 0, scraping = false, struck = false, jolt = 0, bounced = false
  let bank: number | undefined, bankRate = 0
  let clearDistance = Infinity
  const suspension = createSuspension(), hop = createHop()
  const focus = new Vector3()
  model.position.set(x, 0, z)
  model.rotation.y = -yaw
  focus.copy(model.position)

  // How far the middle of the bike moves when the tail swings around the front wheel.
  const tail = (): Point => ({
    x: halfWheelbase * (Math.sin(yaw) - Math.sin(yaw + slide)),
    z: -halfWheelbase * (Math.cos(yaw) - Math.cos(yaw + slide)),
  })

  // Riding straight at a wall, a railing or the shore, the rider locks the rear wheel in time.
  // Steering clear or braking first leaves the decision to the player. For a person they always stop,
  // even if it would be just a graze or at walking pace. Returns the braking, in m/s².
  function brace(dt: number, { throttle, steer, brake }: Controls, world: Terrain) {
    rest = Math.max(0, rest - dt)
    if (!world.ahead || brake || speed < 0 || (saving && speed < .1)) {
      if (!saving || brake) { saving = undefined; return 0 }
      return 6
    }
    if (speed < .1 && throttle <= 0) return 0
    const most = cargo.load.brake, start = Math.min(8.5, most * .8), margin = .7, pace = Math.max(speed, 1)
    const bend = steer * swerve(pace) * cargo.load.turn / pace
    const edge = world.ahead({ x, z }, yaw, bend, speed ** 2 / (2 * start) + margin + .4)
    if (!edge || !(edge.alive || (Math.abs(edge.turn) >= .75 && speed >= (saving ? .1 : 3)))) { saving = undefined; return 0 }
    const space = edge.alive ? .95 : margin
    const needed = speed ** 2 / (2 * Math.max(.05, edge.distance - space))
    // Nobody pushes their way through people: with one right in front, the bicycle waits.
    if (edge.alive && !saving && speed < 1.2) return edge.distance <= space ? 6 : 0
    if (!saving && needed < start) return 0
    // The faster, the more the tail comes round.
    // A short skid in traffic leaves the front wheel pointing at the hazard, so holding
    // the pedal cannot send the rider around the bumper before they choose a way out.
    const angle = edge.alive ? .32 : Math.max(.8, Math.min(1.25, Math.abs(edge.turn)))
    saving ??= { swing: Math.sign(edge.turn) * angle * Math.min(1, (speed / 4) ** 2), from: speed }
    return Math.max(4, Math.min(most, needed))
  }

  // Contact takes away the speed that went into the edge and lets the rest run along it.
  function touch(dt: number, before: number, heading: number, at: Point, world: Terrain, hit: (speed: number) => void) {
    const feel = .6, sign = Math.sign(before), ux = Math.sin(heading) * sign, uz = -Math.cos(heading) * sign
    const far = world.resolve(at, { x: at.x + ux * feel, z: at.z + uz * feel }, .45).position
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

  // Through something that breaks, or back from something that holds.
  function shove(keep: number) {
    speed *= keep
    saving = undefined
    jolt = Math.abs(speed) > .05 ? jolted : 0
    if (feedback.towed) tow.drop()
    if (keep > 0) return
    motion.cutPower()
    bounced = keep < 0
    rest = .12
  }

  // Wind and whatever swings on the rack carry the bicycle sideways.
  function sidle(dt: number, world: Terrain) {
    const off = pulling.push * dt
    if (Math.abs(off) > 1e-6) ({ x, z } = world.resolve({ x, z }, { x: x + Math.cos(yaw) * off, z: z + Math.sin(yaw) * off }, .45).position)
  }

  // A wide load reaches further than the handlebar: what it catches holds that side back.
  let snagged = 0
  function squeeze(dt: number, before: Pose, world: Terrain) {
    const { reach } = cargo.load, pace = Math.abs(speed)
    const tip = (at: Point, yaw: number, side: number) => ({ x: at.x - Math.sin(yaw) * .5 + Math.cos(yaw) * side * reach, z: at.z + Math.cos(yaw) * .5 + Math.sin(yaw) * side * reach })
    // Metres of load inside something, on the left and on the right.
    const caught = (at: Point, yaw: number) => [-1, 1].map(side => {
      const from = { x: at.x - Math.sin(yaw) * .5, z: at.z + Math.cos(yaw) * .5 }, end = world.resolve(from, tip(at, yaw, side), .1)
      return end.blocked ? reach - Math.hypot(end.position.x - from.x, end.position.z - from.z) : 0
    }) as [number, number]
    snagged = Math.max(0, snagged - dt)
    const [left, right] = caught({ x, z }, yaw), over = Math.max(left, right)
    if (over < .02) return
    const side = right > left ? 1 : -1, shift = Math.min(over, 1.6 * dt + .01)
    if (!snagged && pace > .8) {
      balance.hit(pace * .7, -side)
      bus.emit('collision', tip({ x, z }, yaw, side))
      snagged = .6
    }
    const aside = world.resolve({ x, z }, { x: x - Math.cos(yaw) * side * shift, z: z - Math.sin(yaw) * side * shift }, .45)
    if (Math.min(left, right) < .02 && over < .3 && !aside.blocked) {
      // Room on the other side: it scrapes along, turning towards what holds it.
      ({ x, z } = aside.position)
      speed *= Math.exp(-5 * dt)
      yaw += side * Math.min(.9, pace * .22) * dt * 3
    } else if (over > Math.max(...caught(before, before.yaw)) - .001) {
      // No room at all: it stays where it still fitted, and only backing out is allowed.
      ({ x, z, yaw } = before)
      speed = 0
    }
  }

  // Under the rider's own steam.
  function roll(dt: number, controls: Controls, world: Terrain, grade: number, still: Still) {
    // After a bounce the rider lets it roll back a little and puts a foot down.
    bounced &&= speed < 0
    const facing = yaw, { flying } = suspension, hold = flying ? 0 : bounced ? 1.7 : dt > 0 ? brace(dt, controls, world) : 0
    // In the air there is nothing to push against, no slope to pull and hardly anything to steer with.
    const move = motion.advance(dt, speed, flying ? { throttle: 0, steer: controls.steer * hopping.steer, brake: false } : hold || rest > 0 ? { ...controls, throttle: 0 } : controls,
      flying ? 'street' : world.surface({ x, z }), flying ? 0 : grade, hold, cargo.load, still)
    feedback = { effort: move.effort, braking: move.braking, ...(move.flow ? { flow: move.flow } : {}), ...(still.strength ? { draft: still.strength } : {}) }
    const accel = dt > 0 ? (move.speed - speed) / dt : 0
    let knock = 0
    // Water holds the wheels back, the deeper the more.
    speed = move.speed * Math.exp(-3.4 * Math.min(.5, flying ? 0 : world.wade?.({ x, z }) ?? 0) * dt)
    const turn = move.turn + (move.distance ? (drift + pulling.yaw) * dt : 0)
    // Locking the rear wheel in a corner swings the tail out. Whatever angle it gained
    // stays as heading once it grips again.
    const pace = Math.abs(move.speed)
    const skid = saving ? Math.min(1, pace / 3) : move.braking && move.speed > 2 ? Math.min(1, (pace - 2) / 3.5) : 0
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
      if (Math.abs(regained) > 1e-5) ({ x, z } = world.resolve({ x, z }, to, .45).position)
    }
    tilt += (-Math.sin(slide) * .34 * (saving ? Math.min(1, pace / 2.5) : 0) - tilt) * (1 - Math.exp(-9 * dt))
    const heading = yaw + turn / 2
    yaw += turn
    const dx = Math.sin(heading) * move.distance
    const dz = -Math.cos(heading) * move.distance
    const from = { x, z }
    if (move.distance) {
      let result = world.resolve(from, { x: x + dx, z: z + dz }, .45)
      const blocked = result.blocked
      if (blocked) {
        // Preserve terrain-provided sliding. Try axis sweeps only on full rejection.
        if (result.position.x === x && result.position.z === z) {
          const axes = [{ x: x + dx, z }, { x, z: z + dz }]
          if (Math.abs(dz) > Math.abs(dx)) axes.reverse()
          for (const to of axes) {
            if (Math.hypot(to.x - x, to.z - z) < .05 * Math.abs(move.distance)) continue
            const slide = world.resolve(from, to, .45)
            if (!slide.blocked) {
              result = slide
              break
            }
          }
        }
        speed = touch(dt, move.speed, heading, result.position, world, hit => {
          const lateral = (x + dx - result.position.x) * Math.cos(heading)
            + (z + dz - result.position.z) * Math.sin(heading)
          balance.hit(hit, Math.abs(lateral) > .001 ? lateral : 0)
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
    sidle(dt, world)
    if (cargo.load.reach) squeeze(dt, { ...from, yaw: facing, speed }, world)
    return { move, from, turn, heading, skid, accel, knock }
  }

  // Behind a vehicle, with one hand on its rope: no pedalling, no hopping, and nothing to brace for.
  function hang(dt: number, controls: Controls, world: Terrain) {
    // It takes both wheels on the ground to reach for it. Once held, a bump does not matter.
    const grab = !!controls.grab && (feedback.towed || !suspension.flying)
    const from = { x, z, yaw, speed }, pull = tow.step(dt, from, { ...controls, grab }, world, pulling.push + 1.5 * pulling.yaw)
    if (!pull) return
    saving = undefined
    rest = 0
    ;({ x, z, yaw, speed } = pull.pose)
    let { slipped } = pull
    if (cargo.load.reach) {
      const before = speed
      squeeze(dt, from, world)
      // The load caught on something: better let go.
      if (speed < before * .5 && !slipped) { slipped = true; tow.drop() }
    }
    if (slipped) balance.hit(towing.lurch, -pull.lateral)
    if (pull.blocked) bus.emit('collision', { x, z })
    const turn = yaw - from.yaw, move = motion.follow(dt, speed, turn)
    move.distance = (x - from.x) * Math.sin(from.yaw + turn / 2) - (z - from.z) * Math.cos(from.yaw + turn / 2)
    feedback = { effort: 0, braking: false, ...(slipped ? {} : { towed: true }) }
    slide *= Math.exp(-7 * dt)
    // The body hangs away from the wake, against the pull of the rope.
    tilt += (-pull.lateral * lean - tilt) * (1 - Math.exp(-6 * dt))
    return { move, from, turn, heading: from.yaw + turn / 2, skid: 0, accel: dt ? (speed - from.speed) / dt : 0, knock: pull.blocked ? .4 : 0 }
  }

  function ride(dt: number, controls: Controls, world: Terrain): Pose {
    const start = contact(world, { x, z }, yaw, radius)
    const free = !suspension.flying && !feedback.towed && !saving && rest <= 0 && Math.abs(speed) >= hopping.pace
    const leap = hop.step(dt, { down: !!controls.crouch, up: !!controls.hop, free }, cargo.load.hop)
    if (leap && dt) suspension.hop(leap)
    const still = draft.step(dt, { x, z, yaw, speed }, !feedback.towed)
    const { move, from, turn, heading, skid, accel, knock } = hang(dt, controls, world) ?? roll(dt, controls, world, start.grade, still)
    streaks.update(dt, still.strength, speed)
    const shaken = dt ? jolt : 0
    if (dt) jolt = 0
    const pace = Math.abs(move.speed)
    const ground = move.distance || move.turn ? contact(world, { x, z }, yaw, radius) : start
    const surface = world.surface({ x, z })
    travelled += move.distance
    if (!suspension.flying) ridden += Math.abs(move.distance)
    const rough = Math.min(1, Math.abs(speed)) * (surface === 'offroad' ? .012 : surface === 'trail' ? .007 : .001)
    const ride = suspension.step(dt, ground.front, ground.rear, {
      accel, knock: Math.max(knock, shaken * .5), rough: [rough * grain(travelled + halfWheelbase), rough * grain(travelled - halfWheelbase)], air: cargo.load.air,
    })
    // Knocking into a step costs some speed, but never stops or reverses the bicycle. Legs and arms
    // take most of the end of a hop.
    if (ride.bump > .015) speed -= Math.sign(speed) * Math.min(Math.abs(speed) * .25, ride.bump * (ride.landed ? 1.2 : 3))
    const thump = Math.min(1, Math.max(ride.bump - .015, 0) * 14 * Math.min(1, pace / 4) + Math.max(knock, shaken)), landed = Math.min(1, ride.landed / hopping.hard)
    const wheel = (off: number) => world.floor!({ x: x + Math.sin(yaw) * off, z: z - Math.cos(yaw) * off })
    if (world.floor) feedback = {
      ...feedback, floor: { front: wheel(halfWheelbase), rear: wheel(-halfWheelbase) }, travelled: ridden,
      corner: dt ? Math.min(1, Math.abs(speed * turn / dt) / hardest) : 0, ...(cargo.empty ? {} : { load: cargo.kind }),
    }
    feedback = { ...feedback, surface, grade: ground.grade, ...(skid ? { skid } : {}), ...(thump > .05 ? { bump: thump } : {}) }
    feedback = { ...feedback, ...(hop.crouch ? { crouch: hop.crouch } : {}), ...(ride.air === undefined ? {} : { air: ride.air }), ...(landed ? { landed } : {}) }
    if (dt) pulling = cargo.step(dt, { speed, yawRate: turn / dt, yaw, accel, bump: thump > .05 ? thump : 0, knock, bell: !!controls.bell })
    if (cargo.kind === 'liquid' && cargo.feedback(pace).state === 'wild' && !caught) { caught = true; balance.hit(3.4, -pulling.yaw) }
    if (cargo.feedback(pace).state !== 'wild') caught = false
    if (!suspension.flying && tow.ready({ x, z })) feedback = { ...feedback, towed: false }
    cargo.fits(guides.update(world, { x, z }, yaw, turn && move.distance ? turn / Math.abs(move.distance) : 0, cargo.load.reach))
    if (cargo.kind !== 'normal') feedback = { ...feedback, cargo: cargo.feedback(pace) }
    show(cargo)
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
    const state = balance.step(dt, speed, move.steering, surface, ride.bump, move.phase, feedback.effort, slopeSide, cargo.load.unsteady)
    drift = state.drift
    animate(dt, speed, move.steering, move.phase, feedback,
      (x - from.x) * Math.sin(heading) - (z - from.z) * Math.cos(heading), ride.sag - .02 * hop.crouch, { ...state, ...move.scoot }, world, ride.travel, cargo.load.turn, tow.arm)
    focus.copy(model.position)
    return { x, z, yaw, speed }
  }

  return {
    model, focus, get feedback() { return feedback }, step: ride,
    carry(kind, how) {
      cargo.carry(kind, how)
      pulling = { yaw: 0, push: 0 }
      show(cargo)
    },
    unload: take,
    knock: shove,
    light,
    paint,
    tow: tow.offer,
    draft: draft.offer,
    teleport(next: Pose, world: Terrain) {
      x = next.x
      z = next.z
      yaw = next.yaw
      speed = 0
      drift = 0
      slide = 0
      saving = undefined
      rest = 0
      tilt = 0
      scraping = false
      struck = false
      jolt = 0
      bounced = false
      bank = undefined
      bankRate = 0
      clearDistance = Infinity
      pulling = { yaw: 0, push: 0 }
      motion.cutPower()
      tow.drop()
      return ride(0, { throttle: 0, steer: 0, brake: false }, world)
    },
  }
}
