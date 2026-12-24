import {
  CylinderGeometry, Group, Quaternion, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { clips, type Frame, type Triple, type Quad } from './gait'

// Joint targets in rider space. Forward is -Z and index 0 is the left side.
export type Stance = { hip: Vector3, chest: Vector3, feet: [Vector3, Vector3], hands: [Vector3, Vector3], footRoll?: [number, number], look?: [yaw: number, roll: number], knees?: [number, number] }

const skin = 0xf0ab77, hair = 0x583236, jacket = 0xf36035, cuff = 0xffb23f
const denim = 0x254268, shoe = 0xeeeae0, sole = 0x8d8578, leather = 0x4d3140
const up = new Vector3(0, 1, 0)
const thighLength = .45, shinLength = .45, upperArm = .29, foreArm = .28

export function createRider() {
  const group = new Group()
  const paints = new Map<number, MeshStandardMaterial>()
  function mesh(geometry: CylinderGeometry | SphereGeometry | RoundedBoxGeometry, color: number, parent: Group) {
    if (!paints.has(color)) paints.set(color, new MeshStandardMaterial({ color, flatShading: true, roughness: .88 }))
    const part = new Mesh(geometry, paints.get(color))
    part.castShadow = part.receiveShadow = true
    parent.add(part)
    return part
  }
  function ball(color: number, w: number, h = w, d = w, x = 0, y = 0, z = 0, parent = group) {
    const part = mesh(new SphereGeometry(1, 9, 6), color, parent)
    part.scale.set(w, h, d)
    part.position.set(x, y, z)
    return part
  }
  function block(color: number, w: number, h: number, d: number, x: number, y: number, z: number,
    parent: Group, radius = .02) {
    const part = mesh(new RoundedBoxGeometry(w, h, d, 1, radius), color, parent)
    part.position.set(x, y, z)
    return part
  }
  // A tapered limb segment with a rounded joint at its start.
  function bone(color: number, start: number, end: number) {
    const tube = mesh(new CylinderGeometry(end, start, 1, 7, 1, true), color, group)
    const joint = ball(color, start)
    return (a: Vector3, b: Vector3) => {
      joint.position.copy(a)
      tube.position.lerpVectors(a, b, .5)
      tube.scale.y = a.distanceTo(b)
      tube.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    }
  }

  // Torso built upright from the hip, then aimed at the chest.
  const torso = new Group()
  group.add(torso)
  const trunk = mesh(new CylinderGeometry(.185, .14, .4, 9), jacket, torso)
  trunk.position.y = .25
  trunk.scale.z = .66
  ball(jacket, .192, .1, .125, 0, .45, 0, torso)
  ball(jacket, .147, .085, .105, 0, .09, 0, torso)
  ball(denim, .142, .11, .11, 0, 0, 0, torso)
  block(leather, .292, .045, .2, 0, .07, 0, torso)
  block(cuff, .1, .055, .02, -.09, .2, -.105, torso, .008)
  block(cuff, .1, .055, .02, .09, .2, -.105, torso, .008)
  block(0xc9d4de, .012, .38, .012, 0, .28, -.122, torso, .004)
  ball(cuff, .082, .035, .075, 0, .51, -.005, torso)
  // Satchel strap across the back and chest, with the bag resting on the hip.
  for (const side of [-1, 1]) {
    const strap = block(leather, .045, .56, .016, 0, .27, side * .116, torso, .006)
    strap.rotation.set(side * .06, 0, side * .56)
  }
  block(leather, .09, .2, .24, .2, .02, .02, torso, .03)
  block(0x916541, .1, .08, .25, .2, .09, .02, torso, .025)

  // Fold-over delivery pack, contrasting flap and enamel mountain badge.
  block(0x153f50, .31, .325, .137, 0, .292, .16, torso, .032)
  block(0x207676, .32, .145, .155, 0, .395, .163, torso, .026)
  block(cuff, .23, .021, .013, 0, .33, .241, torso, .003)
  for (const side of [-1, 1]) {
    block(leather, .032, .103, .018, side * .089, .314, .245, torso)
    block(0xffe4ad, .037, .029, .022, side * .089, .31, .251, torso)
    block(0xffe4ad, .018, .083, .012, side * .025, .211, .233, torso).rotation.z = side * .72
  }
  ball(cuff, .139, .064, .134, 0, .511, 0, torso)
  const head = new Group()
  head.scale.setScalar(1.23)
  group.add(head)
  mesh(new CylinderGeometry(.047, .052, .1, 14), skin, head).position.y = .02
  ball(skin, .098, .122, .105, 0, .15, -.005, head)
  ball(skin, .016, .026, .022, 0, .14, -.108, head)
  for (const side of [-1, 1]) {
    ball(skin, .016, .028, .018, side * .098, .15, 0, head)
    ball(0x2b211c, .011, .013, .008, side * .036, .167, -.1, head)
    block(hair, .04, .009, .01, side * .037, .195, -.099, head, .004)
  }
  block(0x9d5a4e, .042, .011, .01, 0, .092, -.098, head, .004)
  ball(hair, .108, .1, .115, 0, .19, .022, head)
  ball(hair, .096, .075, .07, 0, .13, .055, head)
  ball(hair, .064, .062, .059, 0, .17, .14, head)
  for (let i = -2; i <= 2; i++)
    ball(hair, .039, .044, .049, i * .038, .232 - Math.abs(i) * .008, -.062 + i * .008, head)
  const limbs = [0, 1].map(index => {
    const side = index ? 1 : -1
    const thigh = bone(denim, .084, .058), shin = bone(denim, .059, .045)
    const arm = bone(jacket, .066, .048), fore = bone(jacket, .05, .037)
    const wrist = bone(cuff, .04, .038)
    const hand = new Group(), foot = new Group()
    group.add(hand, foot)
    ball(skin, .033, .042, .05, 0, 0, 0, hand)
    ball(skin, .014, .016, .032, -side * .027, 0, -.022, hand)
    block(shoe, .108, .075, .235, 0, -.028, -.052, foot, .035)
    block(sole, .114, .025, .245, 0, -.066, -.052, foot, .01)
    block(cuff, .11, .014, .06, 0, -.018, -.05, foot, .005)
    return { side, thigh, shin, arm, fore, wrist, hand, foot }
  })

  // Two-bone inverse kinematics: place the middle joint towards `pole`.
  function joint(a: Vector3, b: Vector3, first: number, second: number, pole: Vector3) {
    const line = b.clone().sub(a)
    const reach = Math.min(first + second - .001, Math.max(Math.abs(first - second) + .001, line.length()))
    line.normalize()
    const end = a.clone().addScaledVector(line, reach)
    const along = (first ** 2 - second ** 2 + reach ** 2) / (2 * reach)
    const bend = pole.clone().addScaledVector(line, -pole.dot(line)).normalize()
    const middle = a.clone().addScaledVector(line, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, first ** 2 - along ** 2)))
    return [middle, end] as const
  }

  const basis = new Matrix4()
  function pose({ hip, chest, feet, hands, footRoll, look = [0, 0], knees = [0, 0] }: Stance) {
    const spine = chest.clone().sub(hip).normalize()
    const right = new Vector3(1, 0, 0).addScaledVector(spine, -spine.x).normalize()
    torso.position.copy(hip)
    torso.quaternion.setFromRotationMatrix(basis.makeBasis(right, spine, right.clone().cross(spine)))
    torso.scale.y = hip.distanceTo(chest) / .46
    head.position.copy(chest).addScaledVector(spine, .07)
    // The head stays mostly level while the back leans.
    head.rotation.set(Math.min(0, spine.z) * .3, look[0], look[1] - spine.x * .5)
    for (const { side, thigh, shin, arm, fore, wrist, hand, foot } of limbs) {
      const index = side < 0 ? 0 : 1
      const socket = hip.clone().addScaledVector(right, side * .095)
      const [knee, ankle] = joint(socket, feet[index]!, thighLength, shinLength, new Vector3(side * (.12 + knees[index]!), 0, -1))
      thigh(socket, knee)
      shin(knee, ankle)
      foot.position.copy(ankle)
      foot.rotation.set(0, 0, footRoll?.[index] ?? 0)
      const shoulder = chest.clone().addScaledVector(right, side * .195).addScaledVector(spine, -.02)
      const [elbow, grip] = joint(shoulder, hands[index]!, upperArm, foreArm, new Vector3(side * .7, -.35, .75))
      arm(shoulder, elbow)
      fore(elbow, grip)
      wrist(elbow.clone().lerp(grip, .82), grip)
      hand.position.copy(grip)
    }
  }
  const nodes = [...group.children]
  const snapshot = () => nodes.map(node => ({ p: node.position.clone(), q: node.quaternion.clone() }))
  // Ease across the switch between solved poses and clips.
  let kind = '', since = -Infinity
  const held = snapshot()
  const shown = snapshot()
  function settle(next: string) {
    const now = performance.now()
    if (kind && next !== kind) {
      shown.forEach((s, i) => { held[i]!.p.copy(s.p); held[i]!.q.copy(s.q) })
      since = now
    }
    kind = next
    const t = Math.min(1, (now - since) / 280)
    nodes.forEach((node, i) => {
      if (t < 1) {
        node.position.lerpVectors(held[i]!.p, node.position, t)
        node.quaternion.slerp(held[i]!.q, 1 - t)
      }
      shown[i]!.p.copy(node.position)
      shown[i]!.q.copy(node.quaternion)
    })
  }

  // Blend idle, walk and run at the same point of their cycles.
  function sample(phase: number, gait: number, time: number) {
    const move = Math.min(1, gait), run = Math.max(0, gait - 1)
    const cycle = (((phase / (Math.PI * 2)) % 1) + 1) % 1
    function at(name: 'idle' | 'walk' | 'run', u: number): Frame {
      const { frames } = clips[name]
      const x = u * frames.length, i = Math.floor(x) % frames.length
      return blend(frames[i]!, frames[(i + 1) % frames.length]!, x % 1)
    }
    let frame = at('idle', (time / clips.idle.duration) % 1)
    if (move) frame = blend(frame, at('walk', cycle), move)
    if (run) frame = blend(frame, at('run', cycle), run)
    return frame
  }
  function blend(a: Frame, b: Frame, t: number): Frame {
    const v = (x: Triple, y: Triple) => x.map((n, i) => n + (y[i]! - n) * t) as Triple
    const q = (x: Quad, y: Quad) => new Quaternion(...x).slerp(new Quaternion(...y), t).toArray() as Quad
    return {
      hips: v(a.hips, b.hips), pelvis: q(a.pelvis, b.pelvis), chest: q(a.chest, b.chest), head: q(a.head, b.head),
      sides: a.sides.map((s, i) => {
        const o = b.sides[i]!
        return {
          upper: v(s.upper, o.upper), fore: v(s.fore, o.fore), thigh: v(s.thigh, o.thigh),
          shin: v(s.shin, o.shin), foot: q(s.foot, o.foot),
        }
      }),
    }
  }

  function ride(stance: Stance) {
    pose(stance)
    settle('seated')
  }

  // Apply the same baked direction tracks directly to the faceted segments.
  function walk(stance: Stance, phase: number, gait: number, time: number) {
    const frame = sample(phase, gait, time)
    torso.position.copy(stance.hip).add(new Vector3(...frame.hips).multiplyScalar(.8))
    torso.quaternion.set(...frame.chest)
    torso.scale.y = 1
    head.position.set(0, .53, 0).applyQuaternion(torso.quaternion).add(torso.position)
    head.quaternion.set(...frame.head)
    let bottom = Infinity
    limbs.forEach(({ side, thigh, shin, arm, fore, wrist, hand, foot }, i) => {
      const track = frame.sides[i]!
      const extend = (a: Vector3, axis: Triple, length: number) =>
        a.clone().addScaledVector(new Vector3(...axis).normalize(), length)
      const hip = new Vector3(.095 * side, 0, 0).applyQuaternion(new Quaternion(...frame.pelvis)).add(torso.position)
      const knee = extend(hip, track.thigh, thighLength)
      const ankle = extend(knee, track.shin, shinLength)
      thigh(hip, knee)
      shin(knee, ankle)
      foot.position.copy(ankle)
      foot.quaternion.set(...track.foot)
      for (const z of [-.168, .066]) {
        const sole = new Vector3(0, -.078, z).applyQuaternion(foot.quaternion)
        bottom = Math.min(bottom, ankle.y + sole.y)
      }
      const shoulder = new Vector3(.184 * side, .44, 0).applyQuaternion(torso.quaternion).add(torso.position)
      const elbow = extend(shoulder, track.upper, upperArm)
      const palm = extend(elbow, track.fore, foreArm)
      arm(shoulder, elbow)
      fore(elbow, palm)
      wrist(elbow.clone().lerp(palm, .82), palm)
      hand.position.copy(palm)
    })
    for (const node of nodes) node.position.y -= bottom
    settle('walking')
  }
  return { group, ride, walk }
}
export type Rider = ReturnType<typeof createRider>
