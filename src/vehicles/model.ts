import { halfWheelbase } from './contact'
import type { Balance } from './balance'
import { createLoads } from './loads'
import { turnRate } from './motion'
import { createPivot, type Scoot } from './scoot'
import type { DriveFeedback, Point, Terrain } from '../core/contracts'
import {
  AdditiveBlending, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, RingGeometry,
  Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createRider, type Stance } from './rider'
import { weld } from './weld'

const rubber = 0x1f2428, teal = 0x159f9d, cream = 0xf0e6cc, leather = 0x5d3d29
const chrome = 0xc3cbcd, dark = 0x3a4247, kraft = 0xd68a43, tape = 0xffdf98
const up = new Vector3(0, 1, 0)
const point = (y: number, z: number, x = 0) => new Vector3(x, y, z)

const radius = .34 // of the wheels, in metres
const hitch = .8 // height of the rope at the other end
// How far an arm has reached for a rope (0..1), which one, and where the rope is tied.
type Arm = { hold: number, hand: 0 | 1, at: Point & { height?: number } }

export function createModel() {
  const model = new Group()
  const body = new Group()
  body.name = 'body'
  model.add(body)
  const paints = new Map<number, MeshStandardMaterial>(), parts = new Set<Mesh<BufferGeometry, MeshStandardMaterial>>()
  function part(geometry: BufferGeometry, color: number, position = new Vector3(), parent = body) {
    if (!paints.has(color)) {
      const metal = color === chrome
      const paint = color === teal || color === cream
      paints.set(color, new MeshStandardMaterial({
        color, flatShading: true, metalness: metal ? .45 : paint ? .2 : 0, roughness: metal ? .28 : paint ? .34 : .75,
      }))
    }
    const mesh = new Mesh<BufferGeometry, MeshStandardMaterial>(geometry, paints.get(color))
    parts.add(mesh)
    mesh.position.copy(position)
    mesh.receiveShadow = mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  function box(color: number, center: Vector3, w: number, h: number, d: number, radius = .02, parent = body) {
    return part(new RoundedBoxGeometry(w, h, d, 1, radius), color, center, parent)
  }
  function oval(color: number, center: Vector3, w: number, h: number, d: number, parent = body) {
    const mesh = part(new SphereGeometry(1, 10, 6), color, center, parent)
    mesh.scale.set(w, h, d)
    return mesh
  }
  function rod(color: number, a: Vector3, b: Vector3, radius: number, parent = body) {
    const mesh = part(new CylinderGeometry(radius, radius, 1, 10), color, new Vector3(), parent)
    mesh.position.lerpVectors(a, b, .5)
    mesh.scale.y = a.distanceTo(b)
    mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    return mesh
  }
  function cable(color: number, points: Vector3[], radius: number, parent = body) {
    return part(new TubeGeometry(new CatmullRomCurve3(points), 14, radius, 5), color, new Vector3(), parent)
  }
  // Ring around the X axis: tyres, rims and fenders.
  function ring(color: number, center: Vector3, radius: number, tube: number, parent: Group,
    arc = Math.PI * 2, start = 0) {
    const geometry = new TorusGeometry(radius, tube, 6, 24, arc)
    geometry.rotateZ(start).rotateY(Math.PI / 2)
    return part(geometry, color, center, parent)
  }
  // Side profile given as (z, y) pairs, extruded across the vehicle with soft edges.
  function panel(color: number, outline: [number, number][], width: number, bevel = .035, parent = body) {
    const shape = new Shape()
    shape.moveTo(...outline[0]!)
    shape.splineThru(outline.slice(1).map(([z, y]) => ({ x: z, y }) as never))
    shape.closePath()
    const geometry = new ExtrudeGeometry(shape, {
      depth: width - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 3,
    })
    geometry.translate(0, 0, bevel - width / 2).rotateY(-Math.PI / 2)
    return part(geometry, color, new Vector3(), parent)
  }

  // The steering assembly pivots around the front axle.
  const fork = new Group()
  fork.name = 'fork'
  fork.position.z = -halfWheelbase
  body.add(fork)
  // Wheel, mudguard and lower legs slide up the fork as the spring compresses.
  const slider = new Group()
  fork.add(slider)
  const front = (y: number, z: number, x = 0) => point(y, z + halfWheelbase, x)
  const wheels = [new Group(), new Group()]
  wheels.forEach((wheel, index) => {
    wheel.position.set(0, radius, index ? 0 : halfWheelbase)
    ;(index ? slider : body).add(wheel)
    const tube = .03, spokes = 14
    ring(rubber, point(0, 0), radius - tube, tube, wheel)
    ring(chrome, point(0, 0), radius - tube * 2, .014, wheel)
    for (let i = 0; i < spokes; i++) {
      const end = point(radius - tube * 2, 0).applyAxisAngle(new Vector3(1, 0, 0), i * Math.PI * 2 / spokes)
      rod(chrome, point(0, 0, i % 2 ? .03 : -.03), end, .0035, wheel)
    }
    rod(chrome, point(0, 0, -.07), point(0, 0, .07), .025, wheel)
  })

  const lamp = box(0xb8262a, point(.71, .96), .085, .06, .04)
  lamp.name = 'taillight'
  lamp.material.emissive.setHex(0xff140a)
  // A soft glow around it after dark: bright in the middle and nothing at the rim.
  const disc = new RingGeometry(0, .2, 18, 6), spread = disc.getAttribute('position')
  disc.setAttribute('color', new Float32BufferAttribute(Array.from({ length: spread.count }, (_, i) => {
    const by = Math.max(0, 1 - Math.hypot(spread.getX(i), spread.getY(i)) / .2) ** 3
    return [by, by * .07, by * .03]
  }).flat(), 3))
  const glow = new Mesh(disc, new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }))
  glow.position.copy(point(.71, .985))
  glow.rotation.x = -.25
  body.add(glow)
  let night = 0, braking = false
  function shine() {
    lamp.material.emissiveIntensity = (braking ? 2 : .12) + .9 * night
    glow.material.opacity = night * (braking ? 1 : .7)
    glow.visible = night > .02
  }
  function light(level: number) {
    night = level
    shine()
  }

  // Delivery parcel strapped to the rear rack.
  const rack = .73, load = .7
  for (const side of [-.13, .13]) {
    rod(dark, point(rack, load - .22, side), point(rack, load + .2, side), .012)
    rod(dark, point(rack, load + .15, side), point(radius, halfWheelbase, side * .7), .01)
  }
  const parcel = [
    box(kraft, point(rack + .14, load), .34, .24, .36, .012),
    box(tape, point(rack + .262, load), .07, .006, .365, .002),
    box(tape, point(rack + .14, load), .345, .03, .07, .004),
    box(cream, point(rack + .15, load + .182), .14, .08, .006, .002),
  ]
  const { show, take } = createLoads(parcel, body)
  // The light shines and the parcel comes and goes: they stay on their own.
  for (const loose of [lamp, ...parcel]) parts.delete(loose)

  const pedals = new Group()
  pedals.name = 'pedals'
  const crank = point(.33, .05), seatTop = point(.83, .17), headTop = point(.9, -.4), headBase = point(.7, -.43)
  rod(teal, crank, seatTop, .024)
  rod(teal, point(.8, .165), headTop.clone().setY(.86), .02)
  rod(teal, crank, headBase, .027)
  rod(teal, headBase, headTop, .032)
  for (const side of [-.055, .055]) {
    const axle = point(radius, halfWheelbase, side)
    rod(teal, crank, axle, .014)
    rod(teal, point(.77, .16), axle, .012)
    rod(chrome, front(.72, -.43, side), front(.46, -.535, side), .012, fork)
    rod(teal, front(.56, -.495, side), front(radius, -halfWheelbase, side), .019, slider)
  }
  box(teal, front(.7, -.43), .15, .05, .06, .015, fork)
  rod(chrome, front(.86, -.405), front(1.08, -.37), .016, fork)
  cable(chrome, [front(1.1, -.32, -.3), front(1.09, -.39, -.16), front(1.08, -.37),
    front(1.09, -.39, .16), front(1.1, -.32, .3)], .013, fork)
  for (const side of [-1, 1]) {
    rod(leather, front(1.1, -.34, .27 * side), front(1.1, -.29, .32 * side), .021, fork)
    cable(chrome, [front(1.1, -.34, .23 * side), front(1.07, -.43, .24 * side), front(1.06, -.4, .28 * side)], .006, fork)
    cable(dark, [front(1.08, -.42, .2 * side), front(.92, -.52, .06 * side), front(.68, -.46, .03 * side)], .004, fork)
  }
  oval(chrome, front(1.12, -.39, -.13), .028, .022, .028, fork)
  oval(dark, front(.93, -.49), .045, .045, .055, fork)
  oval(0xfff0bd, front(.93, -.535), .033, .033, .016, fork)
  ring(teal, front(radius, -halfWheelbase), radius + .025, .016, slider, 2.2, .7)
  ring(teal, point(radius, halfWheelbase), radius + .025, .016, body, 2.5, .35)
  rod(chrome, seatTop, point(.9, .19), .014)
  panel(leather, [[.02, .9], [.1, .92], [.25, .945], [.32, .915], [.24, .89], [.08, .89]], .13, .025)
  ring(chrome, crank.clone().setX(.055), .085, .009, body)
  for (let i = 0; i < 5; i++)
    rod(chrome, crank.clone().setX(.055), crank.clone().add(point(.085, 0, .055)
      .applyAxisAngle(new Vector3(1, 0, 0), i * Math.PI * .4)), .007)
  rod(dark, point(.414, .05, .055), point(radius + .045, halfWheelbase, .055), .006)
  rod(dark, point(.248, .05, .055), point(radius - .045, halfWheelbase, .055), .006)
  pedals.position.copy(crank)
  body.add(pedals)
  for (const side of [-1, 1]) {
    rod(chrome, point(0, 0, side * .075), point(side * .15, 0, side * .075), .012, pedals)
    box(dark, point(side * .15, 0, side * .12), .105, .02, .084, .006, pedals)
  }
  rod(chrome, crank.clone().setX(-.08), crank.clone().setX(.08), .02)

  const rider = createRider()
  model.add(rider.group, weld([...parts]))
  // Where the hand holds a rope: whoever draws the rope looks it up by name.
  const grip = new Object3D()
  grip.name = 'grip'
  rider.group.add(grip)
  const grips = point(1.115, -.33, .28)
  function seated(phase: number, feedback: DriveFeedback, turn: number, bounce: number, time = 0): Stance {
    const { crouch = 0 } = feedback
    const effort = feedback.effort * (1 - crouch)
    const sway = Math.cos(phase) * effort
    const lean = feedback.braking ? .025 : -.035 * effort - Math.max(0, feedback.grade ?? 0) * .25
    const breathe = .006 * Math.sin(time * 1.9)
    const pump = .016 * Math.abs(Math.sin(phase)) * effort
    const tilt = turn * .11
    // Gathering for a hop, elbows and back bend; in the air the rider rises off the saddle and the
    // bicycle comes up to meet the knees.
    const hip = point(.985 + bounce + .015 * crouch + .085 * perch, .16 + .05 * crouch + .07 * perch, .022 * sway)
    const chest = point(1.375 + bounce + breathe - pump - .15 * crouch + .05 * perch, -.07 + lean - .06 * crouch - .02 * perch, .055 * sway - tilt)
    const feet = [-1, 1].map(side => point(.4 + side * .15 * Math.cos(phase), .08 - side * .15 * Math.sin(phase), side * .12)) as Stance['feet']
    // Hands follow the handlebar as it turns.
    const hands = [-1, 1].map(side => point(grips.y, grips.z + halfWheelbase, side * grips.x)
      .applyAxisAngle(up, turn).add(point(0, -halfWheelbase))) as Stance['hands']
    return { hip, chest, feet, hands }
  }

  let corner = 0
  let time = 0
  let backing = 0
  let standing = 0
  let tucking = 0
  // How far off the saddle, 0..1.
  let perch = 0
  const pivot = createPivot()
  function animate(dt: number, speed: number, steer: number, phase: number,
    feedback: DriveFeedback, distance: number, sag = 0, balance?: Balance & Partial<Scoot>, terrain?: Terrain,
    springs: readonly [number, number] = [0, 0], nimble = 1, arm?: Arm) {
    const path = distance * Math.hypot(1, feedback.grade ?? 0)
    time += dt
    wheels.forEach(wheel => wheel.rotation.x -= path / radius)
    ;({ braking } = feedback)
    shine()
    slider.position.y = springs[0]
    wheels[0]!.position.y = radius + springs[1]
    const blend = 1 - Math.exp(-13 * dt)
    pedals.rotation.x = -phase
    const wobble = balance?.roll ?? 0
    // Lean as far as the corner demands and point the wheel along the arc.
    const pace = Math.abs(speed)
    const yawRate = steer * turnRate(pace) * nimble
    const lean = -Math.max(-.5, Math.min(.5, Math.atan(yawRate * pace / 9.81) * .7))
    const entry = lean - corner
    corner += entry * (1 - Math.exp(-7 * dt))
    // The bars flick the opposite way for an instant to tip the bicycle in.
    const aim = -Math.max(-.42, Math.min(.42, Math.atan(2 * halfWheelbase * yawRate / Math.max(.8, pace)) * .8))
      - entry * .2 * Math.min(1, pace / 5)
    fork.rotation.y += (aim + wobble * .85 - fork.rotation.y) * blend
    const support = balance ? balance.side * balance.foot : 0
    // Out of the saddle on climbs or in full rhythm, rocking the bicycle; low when flying downhill.
    const toward = (value: number, goal: boolean, rate: number) => value + (Number(goal) - value) * (1 - Math.exp(-rate * dt))
    const pushing = speed > .5 && feedback.effort > 0
    standing = toward(standing, pushing && ((feedback.grade ?? 0) > .06 || (feedback.flow ?? 0) >= 2), 5)
    tucking = toward(tucking, speed > 7.3 && (!feedback.effort || (feedback.draft ?? 0) > .5) && !feedback.braking, 3)
    // Blend between poses. Adding the downhill tuck to a full crouch folds the torso over the bars.
    const riding = 1 - (feedback.crouch ?? 0)
    const tuck = riding * tucking, stand = riding * (1 - tucking) * standing
    const rock = .075 * stand * Math.sin(phase)
    const primary: 0 | 1 = (balance?.side ?? -1) < 0 ? 0 : 1
    const pivoting = !!balance && !!terrain && balance.foot > .5 && pace < .15 && Math.abs(steer) > .05
    pivot.step(dt, pivoting, yawRate, primary)
    const p = pivot.active * (balance?.foot ?? 0)
    const [leftStep, rightStep] = pivot.feet
    const stepShift = (rightStep.lift - leftStep.lift) * p
    body.rotation.z = Math.max(-.66, Math.min(.66, corner + wobble + rock)) - support * .145 * (1 - p * .68) + stepShift * .028
    perch += (Number(feedback.air !== undefined) - perch) * (1 - Math.exp(-15 * dt))
    const stance = seated(phase, speed < 0 ? { ...feedback, effort: 0 } : feedback, fork.rotation.y, sag, time)
    // Shoulders move inside the corner, eyes stay level and look for the exit.
    const inside = -corner
    stance.chest.x += inside * .1
    stance.hip.x += inside * .035
    stance.chest.y -= Math.abs(inside) * .05
    stance.look = [-inside * .7, inside * .55]
    stance.hip.y += .12 * stand + .02 * tuck
    stance.hip.z += -.13 * stand + .05 * tuck
    stance.chest.y += .06 * stand - .15 * tuck
    stance.chest.z -= .1 * stand + .13 * tuck
    stance.chest.x += rock * 1.1
    const open = feedback.effort ? 0 : Math.abs(inside) * .8
    stance.knees = inside < 0 ? [open, 0] : [0, open]
    rider.group.position.set(0, 0, 0)
    rider.group.rotation.set(0, 0, body.rotation.z)
    if (balance && terrain) {
      const { foot, side, jolt, offset = 0, lift = 0 } = balance
      // Look over the shoulder on the side of the pushing foot.
      backing += (Number(speed < -.1) - backing) * (1 - Math.exp(-6 * dt))
      stance.look = [(stance.look?.[0] ?? 0) - side * .95 * backing, stance.look?.[1] ?? 0]
      stance.chest.x += side * .03 * backing
      // Take weight off the saddle and catch a fall with the shoulders.
      stance.hip.y -= .061 * foot + .04 * jolt
      stance.hip.z -= .108 * foot
      stance.hip.x += .049 * support
      stance.chest.x += .014 * support + wobble * .37
      stance.chest.z -= .06 * foot + .16 * jolt
      stance.chest.y -= .038 * foot + .085 * jolt
      if (p > 0) {
        stance.look = [(stance.look?.[0] ?? 0) - steer * .35 * p, stance.look?.[1] ?? 0]
        stance.hip.x -= support * .032 * p + stepShift * .016
        stance.hip.y += .01 * (leftStep.lift + rightStep.lift) * p
        stance.chest.x -= support * .01 * p + stepShift * .012
      }
      if (foot > 0) {
        const footRoll: [number, number] = [0, 0]
        const tread: [number, number] = [1, 1]
        const knees: [number, number] = [stance.knees?.[0] ?? 0, stance.knees?.[1] ?? 0]
        for (const index of [0, 1] as const) {
          const isPrimary = index === primary, w = isPrimary ? foot : p
          if (w <= 0) continue
          const s = index === 0 ? -1 : 1, step = index === 0 ? leftStep : rightStep
          const zOff = isPrimary ? offset + step.offset * p : step.offset
          const liftY = isPrimary ? Math.max(.075 * lift, .068 * step.lift * p) : .068 * step.lift
          const lat = s * (.43 + .032 * step.lift * (isPrimary ? p : 1))
          // Sample the actual sole position, including the kerb, in world space.
          const ankle = model.localToWorld(point(0, .04 + zOff, lat))
          ankle.y = terrain.height(ankle) + .079 + liftY
          rider.group.worldToLocal(ankle)
          const shoe = stance.feet[index]!
          shoe.lerp(ankle, w)
          shoe.x += s * .105 * Math.sin(Math.PI * w)
          shoe.y += .055 * Math.sin(Math.PI * w)
          footRoll[index] = -body.rotation.z * w
          tread[index] = Math.min(1, 1 - w + .22 * step.lift * p)
          if (p > 0) knees[index] = Math.max(knees[index]!, .12 * w * p)
        }
        stance.footRoll = footRoll
        stance.tread = tread
        stance.knees = knees
      }
    }
    if (arm && terrain) {
      // One arm reaches for the rope and the other one keeps the handlebar.
      const { at, hold, hand } = arm, shoulder = stance.chest.clone().add(point(-.02, 0, hand ? .195 : -.195))
      const far = rider.group.worldToLocal(new Vector3(at.x, terrain.height(at) + (at.height ?? hitch), at.z)).sub(shoulder).clampLength(0, .5).add(shoulder)
      stance.hands[hand]!.lerp(far, hold)
      stance.chest.z += .05 * hold
      stance.look = [(stance.look?.[0] ?? 0) * (1 - hold), stance.look?.[1] ?? 0]
      grip.position.copy(stance.hands[hand]!)
    }
    rider.pose(stance)
    return stance
  }
  animate(0, 0, 0, .6, { effort: 0, braking: false }, 0)
  return { model, rider, animate, show, take, light }
}
