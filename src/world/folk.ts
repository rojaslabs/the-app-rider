import { Group } from 'three'
import { assemble, joints, model, type Figure, type Look, type Manner } from '../core/people/figure'

export { joints, type Look, type Manner }

// How the body is held: three turns per bone, and how far the hips sink.
export type Pose = { turns: Float32Array, sink: number, shift: number, step: number, manner: Manner, stoop: number, side: 1 | -1 } // `step`: how far the legs open
export type Gesture = 'idle' | 'wave' | 'reach' | 'hold'
// Anything else somebody does, such as playing an instrument, on top of standing there. See play.ts.
export type Act = (pose: Pose, seconds: number) => void
export const turn = (pose: Pose, bone: number, x: number, y = 0, z = 0) => { pose.turns[bone * 3] = x; pose.turns[bone * 3 + 1] = y; pose.turns[bone * 3 + 2] = z }

// Shared animations. `t` runs on its own for each person, `stride` counts radians of walking and `pace` is 0..1.
function animate(pose: Pose, gesture: Gesture | Act, t: number, stride: number, pace: number) {
  const { turns, step, manner, stoop, side: lean } = pose, breath = Math.sin(t * 1.7), sway = Math.sin(t * .55), still = 1 - pace
  turns.fill(0)
  // Standing, the weight rests on one leg: the hips drop on the other side and the shoulders make up for it.
  const rest = still * (.8 + .2 * sway) * lean * (1 - stoop * .5)
  turn(pose, 0, 0, .1 * pace * Math.sin(stride) + .1 * rest, -.065 * rest)
  turn(pose, 1, .02 + .014 * breath + .07 * pace + .22 * stoop, -.16 * pace * Math.sin(stride) - .08 * rest, .11 * rest)
  turn(pose, 2, -.02 - .012 * breath - .05 * pace - .17 * stoop, (.32 * Math.sin(t * .37) + .16 * Math.sin(t * .83 + 1)) * still, -.05 * rest + .04 * Math.sin(t * .6) * still)
  for (const [side, arm, leg] of [[-1, 3, 7], [1, 5, 9]] as const) {
    const swing = Math.sin(stride) * side, bears = side === lean
    turn(pose, arm, (.55 * swing) * pace + (bears ? .05 : -.1) * still, 0, side * (.07 + .015 * breath) - .06 * rest)
    turn(pose, arm + 1, -.2 - (bears ? 0 : .16) * still - .5 * pace * Math.max(.3, -swing), 0, side * -.05 * still)
    // The feet stay flat while the weight shifts from one to the other.
    turn(pose, leg, -.62 * swing * pace * step - (bears ? 0 : .2 * step) * still, (bears ? .08 : .34) * side * still, (side * .02 + .065 * rest) * still + (bears ? 0 : side * .05 * still))
    turn(pose, leg + 1, pace * step * (.12 + .95 * Math.max(0, Math.cos(stride) * side) ** 1.5) + (bears ? 0 : .3 * step) * still, 0, 0)
  }
  pose.sink = pace * .035 * Math.cos(stride * 2) - .012 * pace - .006 * still
  pose.shift = .028 * rest
  if (gesture === 'wave') {
    turn(pose, 3, -.25, 0, -2.62 + .08 * Math.sin(t * 9))
    turn(pose, 4, -.1, 0, -.12 - .4 * Math.sin(t * 9))
    turns[2 * 3 + 2]! += .08
  } else if (gesture === 'reach' || gesture === 'hold') {
    const out = gesture === 'reach', bob = .02 * Math.sin(t * 5)
    for (const [side, arm] of [[-1, 3], [1, 5]] as const) {
      turn(pose, arm, (out ? -1 : -.42) + bob, 0, side * (out ? .02 : .06))
      turn(pose, arm + 1, out ? -.45 : -1.12 - bob, 0, side * -.06)
    }
    turns[3]! += out ? .16 : -.05
  } else if (typeof gesture === 'function') gesture(pose, t)
  else if (still > .6) {
    const arms = [[-1, 3], [1, 5]] as const
    // Hands on the hips, behind the back, or one at the chin with the other arm across.
    if (manner === 'hips') for (const [side, arm] of arms) { turn(pose, arm, .3, 0, side * .72); turn(pose, arm + 1, -.35, side * .5, side * -1.65) }
    if (manner === 'behind') for (const [side, arm] of arms) { turn(pose, arm, .38, 0, side * .16); turn(pose, arm + 1, -.1, 0, side * -.75) }
    if (manner === 'thinking') { turn(pose, 3, -.5, 0, .12); turn(pose, 4, -2.05, 0, .42); turn(pose, 5, -.22, 0, .02); turn(pose, 6, -1.3, 0, -1.05); turns[2 * 3]! += .06 }
  }
}

// People of the valley, moved by the same few animations. Each one is a single mesh, so one more
// neighbour costs one more draw call. With `figure`, one that somebody has already modelled.
export function createPerson(look: Look, figure: Figure = model(look)) {
  const root = new Group(), tall = look.height ?? (look.child ? 1.2 : 1.7), { bones, mesh, dispose } = assemble(figure, root)
  root.scale.setScalar(tall / 1.74)
  // Where something held with both hands goes.
  const hands = new Group()
  hands.position.set(0, 1.03 - joints[1]![1], .4)
  bones[1]!.add(hands)
  const narrow = look.bottom[0] === 'skirt' || look.bottom[0] === 'dress'
  const goal: Pose = { turns: new Float32Array(joints.length * 3), sink: 0, shift: 0, step: narrow ? .46 : 1, manner: look.manner ?? 'easy', stoop: look.stoop ?? 0, side: tall * 100 % 2 < 1 ? 1 : -1 }, now = goal.turns.slice()
  let sink = 0, shift = 0, started = false, stride = 0
  return {
    root, hands, tall, chest: bones[1]!, triangles: mesh.geometry.index!.count / 3,
    // `speed` in metres per second along the ground.
    update(dt: number, seconds: number, gesture: Gesture | Act, speed = 0) {
      stride += dt * speed * 4.6 / tall * 1.7
      animate(goal, gesture, seconds, stride, Math.min(1, speed / 1.6))
      const follow = started ? 1 - Math.exp(-(typeof gesture === 'function' ? 22 : speed > .1 ? 16 : 9) * dt) : 1
      started = true
      // The short way round: two sets of turns can say the same and differ in a whole one.
      for (let i = 0; i < now.length; i++) { const way = goal.turns[i]! - now[i]!; now[i]! += (way - Math.PI * 2 * Math.round(way / (Math.PI * 2))) * follow }
      sink += (goal.sink - sink) * follow
      shift += (goal.shift - shift) * follow
      bones.forEach((bone, i) => bone.rotation.set(now[i * 3]!, now[i * 3 + 1]!, now[i * 3 + 2]!))
      bones[0]!.position.set(shift, joints[0]![1] + sink, 0)
    },
    dispose,
  }
}
export type Person = ReturnType<typeof createPerson>
