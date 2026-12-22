import type { DriveFeedback } from '../core/contracts'
import {
  BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial,
  SphereGeometry, TorusGeometry, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const ink = 0x233139
const ocean = 0x147979
const cream = 0xffedbf
const coral = 0xf35b48
const brass = 0xffb941
const steel = 0xaccbc5
const skin = 0xb96543
const up = new Vector3(0, 1, 0)
const point = (y: number, z: number, x = 0) => new Vector3(x, y, z)

export function createModel(bike: boolean) {
  const model = new Group()
  const body = new Group()
  model.add(body)
  const paints = new Map<number, MeshStandardMaterial>()
  function part(parent: Group, geometry: BoxGeometry | CylinderGeometry | SphereGeometry | TorusGeometry,
    color: number, position: Vector3) {
    if (!paints.has(color)) paints.set(color, new MeshStandardMaterial({ color, flatShading: true }))
    const mesh = new Mesh(geometry, paints.get(color))
    mesh.position.copy(position)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  function box(color: number, center: Vector3, w: number, h: number, d: number, radius = .025, parent = body) {
    return part(parent, new RoundedBoxGeometry(w, h, d, 1, radius), color, center)
  }
  function oval(color: number, center: Vector3, w: number, h: number, d: number) {
    const mesh = part(body, new SphereGeometry(1, 12, 8), color, center)
    mesh.scale.set(w, h, d)
    return mesh
  }
  function rod(color: number, a: Vector3, b: Vector3, radius: number, parent = body) {
    const mesh = part(parent, new CylinderGeometry(radius, radius, 1, 8), color, a)
    function place(start: Vector3, end: Vector3) {
      mesh.position.lerpVectors(start, end, .5)
      mesh.scale.y = start.distanceTo(end)
      mesh.quaternion.setFromUnitVectors(up, end.clone().sub(start).normalize())
    }
    place(a, b)
    return place
  }

  const radius = bike ? .34 : .25
  const fork = new Group()
  fork.position.z = -.59
  body.add(fork)
  const wheels = [new Group(), new Group()]
  wheels.forEach((wheel, index) => {
    wheel.position.set(0, radius, index ? 0 : .59)
    ;(index ? fork : body).add(wheel)
    const tube = bike ? .036 : .074
    part(wheel, new TorusGeometry(radius - tube, tube, 8, 24), ink, point(0,0)).rotation.y = Math.PI / 2
    part(wheel, new TorusGeometry(radius - tube * 2, .018, 6, 24), cream, point(0,0)).rotation.y = Math.PI / 2
    for (let i = 0; i < 5; i++) {
      const end = point(radius - tube * 2, 0).applyAxisAngle(new Vector3(1,0,0), i * Math.PI / 5)
      rod(steel, end, end.clone().negate(), bike ? .006 : .026, wheel)
    }
    rod(brass, point(0,0,-.09), point(0,0,.09), .055, wheel)
  })
  const seat = point(.87,.17)
  const crank = point(.33,.03)
  const neck = point(.76,-.42)
  if (bike) {
    rod(ocean, crank, seat, .034)
    rod(ocean, crank, neck, .04)
    rod(ocean, point(.73,.14), neck, .03)
    rod(coral, point(.45,.6), point(.62,.6), .032)
  } else {
    box(ocean, point(.56,.36), .47,.49,.81,.16)
    box(cream, point(.34,-.19), .42,.1,.68)
    box(ocean, point(.66,-.45), .46,.65,.16,.08).rotation.x = .2
    box(coral, point(.63,.765), .28,.11,.05)
    box(cream, point(.48,.77), .2,.1,.025)
    box(ocean, point(.51,0), .23,.12,.51,.06,fork)
    box(ink, point(.25,.52,.19), .12,.14,.58)
  }
  box(ink, seat, bike ? .22 : .4,.105,bike ? .31 : .65)
  rod(steel, neck, point(1.11,-.36), .04)
  rod(ink, point(1.11,-.36,-.34), point(1.11,-.36,.34), .023)
  box(cream, point(1.08,-.47), bike ? .1 : .23,.14,.13)

  // Rider and insulated courier bag
  const upperBody = new Group()
  body.add(upperBody)
  const firstPart = body.children.length
  oval(ink, point(.99,.15), .18,.14,.16)
  box(ocean, point(1.25,.035), .4,.55,.29,.12).rotation.x = -.32
  oval(skin, point(1.63,-.105), .165,.196,.17)
  oval(ink, point(1.66,-.04), .177,.165,.147)
  oval(cream, point(1.76,-.11), .214,.163,.235)
  oval(brass, point(1.73,-.275), .193,.035,.15)
  oval(coral, point(1.763,-.11), .043,.166,.238)
  box(coral, point(1.27,.34), .49,.465,.325,.06).rotation.x = -.12
  box(0xc53935, point(1.39,.34), .5,.045,.35)
  box(coral, point(1.46,.33), .52,.118,.37,.04)
  box(cream, point(1.14,.522), .44,.04,.015)
  box(cream, point(1.28,.516), .18,.12,.025)
  for (const side of [-1,1]) {
    box(brass, point(1.3,.535,side*.04), .105,.016,.012).rotation.z = side*.55
  }

  upperBody.add(...body.children.slice(firstPart))
  const legs = [-1,1].map(side => {
    const rear = point(radius,.59,side*.095)
    rod(ocean, rear, crank, .019)
    rod(ocean, rear, seat, .019)
    rod(ocean, point(radius,0,side*.095), point(.76,.17,side*.045), .025, fork)
    const elbow = point(1.21,-.14,side*.265)
    const hand = point(1.11,-.36,side*.29)
    rod(ocean, point(1.41,0,side*.158), elbow, .078)
    rod(skin, elbow, hand, .052)
    oval(ink, hand, .064,.063,.069)
    oval(ink, point(1.63,-.241,side*.076), .017,.025,.017)
    rod(cream, point(1.43,.25,side*.15), point(1.5,-.04,side*.15), .028)
    if (!bike) {
      rod(ink, hand, point(1.33,-.42,side*.38), .013)
      oval(steel, point(1.33,-.42,side*.38), .076,.056,.035)
    }
    const hip = point(.99,.15,side*(bike ? .115 : .225))
    const thigh = rod(ink, hip, crank, .085)
    const shin = rod(0x325463, hip, crank, .063)
    const shoe = box(cream, crank,.127,.105,.218)
    const arm = bike ? rod(steel, crank, hip, .018) : undefined
    return (phase: number) => {
      const foot = bike ? point(.38 + side*.153*Math.cos(phase), .03 - side*.153*Math.sin(phase), hip.x)
        : point(.445,-.19,hip.x)
      const reach = hip.distanceTo(foot)
      const knee = hip.clone().lerp(foot,.5).addScaledVector(
        point(hip.z-foot.z, foot.y-hip.y).normalize(), Math.sqrt(Math.max(0, .41**2 - reach**2/4)))
      thigh(hip, knee)
      shin(knee, foot)
      shoe.position.copy(foot)
      shoe.position.z -= .035
      arm?.(crank, point(foot.y-.05,foot.z,foot.x))
    }
  })

  function animate(dt: number, speed: number, steer: number, phase: number,
    feedback: DriveFeedback, distance: number) {
    legs.forEach(move => move(phase))
    wheels.forEach(wheel => wheel.rotation.x -= distance / radius)
    const blend = 1 - Math.exp(-(bike ? 13 : 9) * dt)
    fork.rotation.y += (-steer*.42 - fork.rotation.y) * blend
    const lean = -steer * Math.min(.31, Math.abs(speed) * .042)
    body.rotation.z += (lean - body.rotation.z) * blend
    const sway = bike ? Math.cos(phase) * feedback.effort : 0
    upperBody.position.x = .035 * sway
    upperBody.position.y = .018 * Math.abs(sway)
    const pitch = feedback.braking ? -.048 * Math.min(1, Math.abs(speed)/3) : -.035 * feedback.effort
    upperBody.rotation.x += (pitch - upperBody.rotation.x) * blend
  }
  animate(0,0,0,.6,{ effort: 0, braking: false },0)
  return { model, animate }
}
