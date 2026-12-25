import { Group, Matrix4, Quaternion, Vector3 } from 'three'
import { assemble, joints } from '../core/people/figure'
import { courier, grasp } from './courier'

// Joint targets in rider space. Forward is -Z and index 0 is the left side.
export type Stance = {
  hip: Vector3, chest: Vector3, feet: [Vector3, Vector3], hands: [Vector3, Vector3], footRoll?: [number, number], look?: [yaw: number, roll: number], knees?: [number, number]
  tread?: [number, number] // how much each ankle works the pedal, 1 by default
}

// Tall enough to reach the pedals and the ground.
const size = 1.08
const at = (i: number) => new Vector3(...joints[i]!)
const between = (a: number, b: number) => at(b).sub(at(a))
// How the figure is built, which is what every turn starts from. They face +z, and their left is +x.
const hips = new Vector3(0, at(7).y, 0), pelvis = at(0).sub(hips), waist = between(0, 1), torso = between(1, 3).y
const limbs = ([[5, 9, 12, 1], [3, 7, 11, -1]] as const).map(([arm, leg, foot, side]) => {
  const hand = new Vector3(side * .222, grasp, .012).sub(at(arm + 1)), upper = between(arm, arm + 1), thigh = between(leg, leg + 1), shin = between(leg + 1, foot)
  return { arm, leg, foot, side, shoulder: between(1, arm), socket: between(0, leg), upper, hand, thigh, shin }
})
const ahead = new Vector3(0, 0, 1), across = new Vector3(1, 0, 0)

export function createRider() {
  const group = new Group(), body = new Group(), { bones, dispose } = assemble(courier(), body)
  body.rotation.y = Math.PI
  body.scale.setScalar(size)
  group.add(body)
  for (const { foot } of limbs) bones[foot]!.name = 'foot'

  const basis = new Matrix4(), x = new Vector3(), y = new Vector3(), z = new Vector3()
  // The turn that stands a limb along `up` with its front towards `front`, as far as it can.
  function frame(up: Vector3, front: Vector3) {
    y.copy(up).normalize()
    z.copy(front).addScaledVector(y, -front.dot(y)).normalize()
    return new Quaternion().setFromRotationMatrix(basis.makeBasis(x.crossVectors(y, z), y, z))
  }
  // From how it was built to pointing at `way`.
  const aim = (built: Vector3, way: Vector3, front: Vector3, was = ahead) => frame(way.clone().negate(), front).multiply(frame(built.clone().negate(), was).invert())

  // Two-bone inverse kinematics: place the middle joint towards `pole`.
  function joint(a: Vector3, b: Vector3, first: number, second: number, pole: Vector3) {
    const line = b.clone().sub(a)
    const reach = Math.min(first + second - .001, Math.max(Math.abs(first - second) + .001, line.length()))
    line.normalize()
    const along = (first ** 2 - second ** 2 + reach ** 2) / (2 * reach)
    const bend = pole.clone().addScaledVector(line, -pole.dot(line)).normalize()
    const middle = a.clone().addScaledVector(line, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, first ** 2 - along ** 2)))
    return [middle, a.clone().addScaledVector(line, reach)] as const
  }
  // From the rider, who looks to -Z, to the figure, who looks to +z.
  const into = (p: Vector3) => new Vector3(-p.x, p.y, -p.z).divideScalar(size)

  function pose({ hip, chest, feet, hands, footRoll, look = [0, 0], knees = [0, 0], tread = [1, 1] }: Stance) {
    const seat = into(hip), top = into(chest), spine = top.clone().sub(seat).normalize()
    // The pelvis tips half as much as the back, and the back makes up for the rest.
    const tip = frame(spine.clone().lerp(new Vector3(0, 1, 0), .45), ahead), root = seat.clone().add(pelvis.clone().applyQuaternion(tip)), middle = root.clone().add(waist.clone().applyQuaternion(tip))
    // Keep the shoulders across the bike. In a deep crouch the spine can point almost
    // straight ahead, so using that direction as the chest's front can flip the pack.
    const upperSpine = top.clone().addScaledVector(spine, torso * .12).sub(middle)
    const back = frame(upperSpine, across.clone().cross(upperSpine))
    bones[0]!.position.copy(root)
    bones[0]!.quaternion.copy(tip)
    bones[1]!.quaternion.copy(tip).invert().multiply(back)
    // The head stays mostly level while the back leans.
    const lean = Math.min(0, -spine.z)
    bones[2]!.rotation.set(-lean * .3, look[0], -look[1] - spine.x * .5)
    bones[2]!.quaternion.premultiply(back.clone().invert())
    for (const [index, { arm, leg, foot, side, shoulder, socket, upper, hand, thigh, shin }] of limbs.entries()) {
      // Pedals turn around the ball of the foot: the heel rises as the leg goes back.
      const heel = socket.clone().applyQuaternion(tip).add(root), goal = into(feet[index]!), work = tread[index]!
      const pitch = work * Math.max(-.12, Math.min(.42, .14 + (heel.z + .28 - goal.z) * 1.1)), ball = new Vector3(0, -.06, .09)
      const sole = new Quaternion().setFromAxisAngle(across, pitch).premultiply(new Quaternion().setFromAxisAngle(ahead, -(footRoll?.[index] ?? 0)))
      goal.add(ball).sub(ball.applyQuaternion(sole))
      const [knee, ankle] = joint(heel, goal, thigh.length(), shin.length(), new Vector3(side * (.12 + knees[index]!), 0, 1)), front = knee.clone().sub(heel.clone().lerp(ankle, .5))
      if (front.lengthSq() < 1e-6) front.copy(ahead)
      const high = aim(thigh, knee.clone().sub(heel), front), low = aim(shin, ankle.clone().sub(knee), front)
      bones[leg]!.quaternion.copy(tip).invert().multiply(high)
      bones[leg + 1]!.quaternion.copy(high).invert().multiply(low)
      bones[foot]!.quaternion.copy(low).invert().multiply(sole)

      const root2 = shoulder.clone().applyQuaternion(back).add(middle), pole = new Vector3(side * .7, -.35, -.75)
      const [elbow, wrist] = joint(root2, into(hands[index]!), upper.length(), hand.length(), pole), inner = pole.clone().negate()
      const over = aim(upper, elbow.clone().sub(root2), inner), way = wrist.clone().sub(elbow)
      // The fist lies across the handlebar, whatever the elbow does.
      const fore = aim(hand, way, new Vector3().crossVectors(across, way.clone().negate()))
      bones[arm]!.quaternion.copy(back).invert().multiply(over)
      bones[arm + 1]!.quaternion.copy(over).invert().multiply(fore)
    }
  }
  return { group, pose, dispose }
}
export type Rider = ReturnType<typeof createRider>
