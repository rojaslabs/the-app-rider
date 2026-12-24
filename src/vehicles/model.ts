import { halfWheelbase } from './contact'
import type { Balance } from './balance'
import { turnRate } from './motion'
import type { Scoot } from './scoot'
import type { DriveFeedback, Terrain } from '../core/contracts'
import {
  CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial,
  Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createRider, type Stance } from './rider'

const rubber = 0x1f2428, teal = 0x159f9d, cream = 0xf0e6cc, leather = 0x5d3d29
const chrome = 0xc3cbcd, dark = 0x3a4247, kraft = 0xd68a43, tape = 0xffdf98
const up = new Vector3(0, 1, 0)
const point = (y: number, z: number, x = 0) => new Vector3(x, y, z)

export function createModel(bike: boolean) {
  const model = new Group()
  const body = new Group()
  body.name = 'body'
  model.add(body)
  const paints = new Map<number, MeshStandardMaterial>()
  function part(geometry: BufferGeometry, color: number, position = new Vector3(), parent = body) {
    if (!paints.has(color)) {
      const metal = color === chrome
      const paint = color === teal || color === cream
      paints.set(color, new MeshStandardMaterial({
        color, flatShading: true, metalness: metal ? .45 : paint ? .2 : 0, roughness: metal ? .28 : paint ? .34 : .75,
      }))
    }
    const mesh = new Mesh(geometry, paints.get(color))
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

  const radius = bike ? .34 : .25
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
    const tube = bike ? .03 : .075
    ring(rubber, point(0, 0), radius - tube, tube, wheel)
    ring(bike ? chrome : cream, point(0, 0), radius - tube * 2, bike ? .014 : .022, wheel)
    for (let i = 0; i < (bike ? 14 : 6); i++) {
      const end = point(radius - tube * 2, 0).applyAxisAngle(new Vector3(1, 0, 0), i * Math.PI * 2 / (bike ? 14 : 6))
      rod(chrome, point(0, 0, i % 2 ? .03 : -.03), end, bike ? .0035 : .022, wheel)
    }
    rod(chrome, point(0, 0, -.07), point(0, 0, .07), bike ? .025 : .07, wheel)
  })

  const lamp = box(0xb8262a, bike ? point(.71, .96) : point(.62, .83), bike ? .07 : .2, .055, .04)
  lamp.material.emissive.setHex(0xff2310)

  // Delivery parcel strapped to the rear rack.
  const rack = bike ? .73 : .9
  const load = bike ? .7 : .72
  for (const side of [-.13, .13]) {
    rod(dark, point(rack, load - .22, side), point(rack, load + .2, side), .012)
    rod(dark, point(rack, load + .15, side), point(radius, halfWheelbase, side * .7), .01)
  }
  box(kraft, point(rack + .14, load), .34, .24, .36, .012)
  box(tape, point(rack + .262, load), .07, .006, .365, .002)
  box(tape, point(rack + .14, load), .345, .03, .07, .004)
  box(cream, point(rack + .15, load + .182), .14, .08, .006, .002)

  const pedals = new Group()
  if (bike) {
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
  } else {
    // Rounded rear cowl, floorboard and leg shield of a classic step-through scooter.
    panel(teal, [[.02, .36], [.06, .62], [.2, .73], [.55, .74], [.82, .66], [.86, .5], [.72, .36], [.36, .3]], .4, .09)
    panel(dark, [[-.36, .27], [-.2, .3], [.1, .31], [.12, .36], [-.3, .36]], .36, .02)
    panel(teal, [[-.3, .28], [-.36, .34], [-.46, .62], [-.47, .88], [-.42, .9], [-.37, .62], [-.27, .38]], .42, .025)
    panel(cream, [[-.35, .36], [-.4, .56], [-.42, .8], [-.39, .8], [-.33, .52], [-.29, .38]], .26, .012)
    panel(leather, [[.03, .76], [.1, .82], [.3, .8], [.52, .83], [.56, .78], [.3, .73], [.08, .73]], .25, .045)
    for (const side of [-.205, .205]) {
      cable(chrome, [point(.54, .16, side), point(.57, .5, side * 1.02), point(.53, .76, side * .9)], .008)
    }
    rod(dark, point(.3, .3, .17), point(.27, .82, .17), .045)
    rod(chrome, point(.27, .8, .17), point(.27, .86, .17), .034)
    // Front fender, forks, column and headlight nacelle.
    for (const side of [-.09, .09]) rod(chrome, front(radius, -halfWheelbase, side), front(.62, -.5, side), .024, slider)
    const fender = oval(teal, front(.5, -halfWheelbase), .13, .075, .27, slider)
    fender.rotation.x = -.06
    rod(teal, front(.56, -.53), front(1.04, -.43), .055, fork)
    oval(teal, front(1.06, -.43), .14, .1, .12, fork)
    oval(chrome, front(1.05, -.53), .082, .082, .035, fork)
    oval(0xfff0bd, front(1.05, -.555), .064, .064, .025, fork)
    for (const side of [-1, 1]) {
      rod(chrome, front(1.08, -.41, .1 * side), front(1.09, -.37, .27 * side), .017, fork)
      rod(leather, front(1.09, -.37, .25 * side), front(1.09, -.35, .34 * side), .024, fork)
      cable(chrome, [front(1.11, -.41, .2 * side), front(1.2, -.42, .29 * side), front(1.27, -.4, .31 * side)], .007, fork)
      oval(dark, front(1.29, -.4, .32 * side), .055, .042, .022, fork)
      oval(0xe29225, point(.56, .84, .16 * side), .032, .026, .018)
    }
    box(cream, point(.44, .86), .18, .11, .012)
  }

  // Only shown while the vehicle is left standing.
  const kickstand = bike ? rod(dark, point(.3, .15, -.06), point(.02, .27, -.19), .011)
    : rod(dark, point(.3, .1, -.14), point(.03, .2, -.24), .015)
  kickstand.visible = false

  const rider = createRider()
  model.add(rider.group)
  const grips = bike ? point(1.115, -.33, .28) : point(1.105, -.37, .3)
  function seated(phase: number, feedback: DriveFeedback, turn: number, bounce: number, time = 0): Stance {
    const sway = bike ? Math.cos(phase) * feedback.effort : 0
    const lean = feedback.braking ? .025 : -.035 * feedback.effort - Math.max(0, feedback.grade ?? 0) * .25
    const breathe = .006 * Math.sin(time * 1.9)
    const pump = bike ? .016 * Math.abs(Math.sin(phase)) * feedback.effort : 0
    const tilt = turn * .11
    const hip = bike ? point(.985 + bounce, .16, .022 * sway) : point(.89 + bounce, .2)
    const chest = bike ? point(1.375 + bounce + breathe - pump, -.07 + lean, .055 * sway - tilt)
      : point(1.335 + bounce + breathe, .06 + lean * .5, -tilt)
    const feet = [-1, 1].map(side => bike
      ? point(.4 + side * .15 * Math.cos(phase), .08 - side * .15 * Math.sin(phase), side * .12)
      : point(.445, -.2, side * .11)) as Stance['feet']
    // Hands follow the handlebar as it turns.
    const hands = [-1, 1].map(side => point(grips.y, grips.z + halfWheelbase, side * grips.x)
      .applyAxisAngle(up, turn).add(point(0, -halfWheelbase))) as Stance['hands']
    return { hip, chest, feet, hands }
  }

  let corner = 0
  let time = 0
  let backing = 0
  let stand = 0
  let tuck = 0
  function animate(dt: number, speed: number, steer: number, phase: number,
    feedback: DriveFeedback, distance: number, sag = 0, balance?: Balance & Partial<Scoot>, terrain?: Terrain,
    springs: readonly [number, number] = [0, 0]) {
    const path = distance * Math.hypot(1, feedback.grade ?? 0)
    time += dt
    wheels.forEach(wheel => wheel.rotation.x -= path / radius)
    lamp.material.emissiveIntensity = feedback.braking ? 2 : .12
    slider.position.y = springs[0]
    wheels[0]!.position.y = radius + springs[1]
    const blend = 1 - Math.exp(-(bike ? 13 : 9) * dt)
    pedals.rotation.x = -phase
    const wobble = balance?.roll ?? 0
    // Lean as far as the corner demands and point the wheel along the arc.
    const pace = Math.abs(speed)
    const yawRate = steer * turnRate(bike, pace)
    const lean = bike ? -Math.max(-.5, Math.min(.5, Math.atan(yawRate * pace / 9.81) * .7))
      : -steer * Math.min(.31, pace * .042)
    const entry = lean - corner
    corner += entry * (1 - Math.exp(-(bike ? 7 : 9) * dt))
    // The bars flick the opposite way for an instant to tip the bicycle in.
    const aim = bike ? -Math.max(-.42, Math.min(.42, Math.atan(2 * halfWheelbase * yawRate / Math.max(.8, pace)) * .8))
      - entry * .2 * Math.min(1, pace / 5) : -steer * .42
    fork.rotation.y += (aim + wobble * .85 - fork.rotation.y) * blend
    const support = balance ? balance.side * balance.foot : 0
    // Out of the saddle on climbs or in full rhythm, rocking the bicycle; low when flying downhill.
    const toward = (value: number, goal: boolean, rate: number) => value + (Number(goal) - value) * (1 - Math.exp(-rate * dt))
    const pushing = bike && speed > .5 && feedback.effort > 0
    stand = toward(stand, pushing && ((feedback.grade ?? 0) > .06 || (feedback.flow ?? 0) >= 2), 5)
    tuck = toward(tuck, bike && speed > 7.3 && !feedback.effort && !feedback.braking, 3)
    const rock = .075 * stand * Math.sin(phase)
    body.rotation.z = Math.max(-.66, Math.min(.66, corner + wobble + rock)) - support * .145
    const stance = seated(phase, bike && speed < 0 ? { ...feedback, effort: 0 } : feedback, fork.rotation.y, sag, time)
    if (bike) {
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
    }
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
      if (foot > 0) {
        // Sample the actual sole position, including the kerb, in world space.
        const index = side < 0 ? 0 : 1
        const ankle = model.localToWorld(point(0, .04 + offset, side * .43))
        ankle.y = terrain.height(ankle) + .079 + .075 * lift
        rider.group.worldToLocal(ankle)
        const shoe = stance.feet[index]!
        shoe.lerp(ankle, foot)
        shoe.x += side * .105 * Math.sin(Math.PI * foot)
        shoe.y += .055 * Math.sin(Math.PI * foot)
        stance.footRoll = [0, 0]
        stance.footRoll[index] = -body.rotation.z * foot
      }
    }
    rider.ride(stance)
    return stance
  }
  const stance = animate(0, 0, 0, .6, { effort: 0, braking: false }, 0)
  return { model, body, rider, kickstand, animate, stance }
}
