import { Euler, Matrix4, Vector3 } from 'three'
import { trio, type Played } from '../data/trio'
import { joints, turn, type Act, type Pose } from './folk'
import { farSide, leaning } from './instruments'

// What people do to the beat of a tune, and how they sit. Hands go to where the instrument is.

// Which note was the last one, and how many beats ago.
function follow(notes: readonly Played[]) {
  const last = { since: Infinity, left: 0, pitch: notes[0]![1], count: 0 }
  return (beat: number) => {
    let low = 0, high = notes.length
    while (low < high) { const middle = low + high >> 1; if (notes[middle]![0] <= beat) low = middle + 1; else high = middle }
    const note = notes[low - 1]
    last.count = low
    last.since = note ? beat - note[0] : Infinity
    last.left = note ? note[2] - last.since : 0 // beats until it falls silent
    last.pitch = (note ?? notes[0]!)[1]
    return last
  }
}
const heard = { accordion: follow(trio.parts.accordion), guitar: follow(trio.parts.guitar), bass: follow(trio.parts.bass) }
const bar = Math.PI * 2 / 3
// Between one tune and the next, while people clap: a bow once the last chord has died away.
const pause = (beat: number) => beat - trio.end
const bow = (beat: number) => { const t = pause(beat) - 2; return t > 0 && t < 4 ? Math.sin(Math.PI * t / 4) ** 2 : 0 }
const resting = (beat: number) => pause(beat) > .5

// Upper arm and forearm as they hang, each with the axis the elbow turns on.
const x = new Vector3(), y = new Vector3(), z = new Vector3(), aim = new Vector3(), pole = new Vector3(), upper = new Vector3(), fore = new Vector3(), hinge = new Vector3()
const whole = new Matrix4(), part = new Matrix4(), angles = new Euler()
const frame = (out: Matrix4, along: Vector3, axis: Vector3) => { y.copy(along); x.copy(axis).addScaledVector(y, -axis.dot(y)).normalize(); return out.makeBasis(x, y, z.crossVectors(x, y)) }
export const palm = [.224, .8, .02] as const // of the left hand, as it hangs
const arms = ([-1, 1] as const).map((side, i) => {
  const bone = i ? 5 : 3, from = new Vector3(...joints[bone]!), elbow = new Vector3(...joints[bone + 1]!), hand = new Vector3(side * palm[0], palm[1], palm[2]), level = new Vector3(1, 0, 0)
  const a = elbow.distanceTo(from), b = hand.distanceTo(elbow)
  return { bone, from, a, b, up: frame(new Matrix4(), elbow.clone().sub(from).divideScalar(a), level).transpose(), low: frame(new Matrix4(), hand.sub(elbow).divideScalar(b), level).transpose() }
}) as [Arm, Arm]
type Arm = { bone: number, from: Vector3, a: number, b: number, up: Matrix4, low: Matrix4 }

// Takes one hand (0 the person's right, 1 the left) to a point of the chest as it stands upright, with
// the elbow out towards a direction.
export function reach(pose: Pose, hand: 0 | 1, px: number, py: number, pz: number, ex: number, ey: number, ez: number) {
  const { bone, from, a, b, up, low } = arms[hand]
  aim.set(px, py, pz).sub(from)
  const far = Math.min((a + b) * .998, Math.max(Math.abs(a - b) + .02, aim.length()))
  aim.normalize()
  pole.set(ex, ey, ez).addScaledVector(aim, -(ex * aim.x + ey * aim.y + ez * aim.z)).normalize()
  const along = (a * a + far * far - b * b) / (2 * far), out = Math.sqrt(Math.max(0, a * a - along * along))
  upper.copy(aim).multiplyScalar(along).addScaledVector(pole, out)
  fore.copy(aim).multiplyScalar(far).sub(upper).normalize()
  upper.normalize()
  hinge.crossVectors(fore, upper).normalize()
  // How the upper arm turns from the way it hangs, and the forearm from there on.
  whole.multiplyMatrices(frame(whole, upper, hinge), up)
  angles.setFromRotationMatrix(whole)
  turn(pose, bone, angles.x, angles.y, angles.z)
  part.multiplyMatrices(frame(part, fore, hinge), low).premultiply(whole.transpose())
  angles.setFromRotationMatrix(part)
  turn(pose, bone + 1, angles.x, angles.y, angles.z)
}
const hips = new Matrix4(), ribs = new Matrix4(), spot = new Vector3(), spin = new Euler()
// The same for a point measured from the feet, for what does not move along with the chest.
export function touch(pose: Pose, hand: 0 | 1, px: number, py: number, pz: number, ex: number, ey: number, ez: number) {
  const { turns } = pose, [hip, chest] = joints as [typeof joints[number], typeof joints[number]]
  hips.makeRotationFromEuler(spin.set(turns[0]!, turns[1]!, turns[2]!)).setPosition(pose.shift, hip[1] + pose.sink, 0)
  ribs.makeRotationFromEuler(spin.set(turns[3]!, turns[4]!, turns[5]!)).setPosition(chest[0] - hip[0], chest[1] - hip[1], chest[2] - hip[2])
  spot.set(px, py, pz).applyMatrix4(hips.multiply(ribs).invert())
  reach(pose, hand, spot.x + chest[0], spot.y + chest[1], spot.z + chest[2], ex, ey, ez)
}

// On something `seat` metres high, for somebody drawn at `scale`.
export function sit(pose: Pose, seat: number, scale: number, t: number) {
  const hip = seat / scale + .1, down = Math.max(.06, Math.min(.7, Math.asin(Math.min(1, Math.max(0, (hip - .5) / .41)))))
  pose.sink = hip - joints[0]![1]
  pose.shift = 0
  turn(pose, 0, -.04)
  for (const [side, leg] of [[-1, 7], [1, 9]] as const) {
    turn(pose, leg, down - Math.PI / 2 + .04, side * .1, 0)
    turn(pose, leg + 1, Math.PI / 2 - down + .03 * side * Math.sin(t * .3), 0, 0)
  }
}

// A point of the double bass, seen from the feet of whoever plays it.
const onBass = new Vector3()
function finger(pose: Pose, hand: 0 | 1, px: number, py: number, pz: number, ex: number, ey: number, ez: number) {
  onBass.set(px, py, pz).applyMatrix4(leaning)
  touch(pose, hand, onBass.x, onBass.y, onBass.z, ex, ey, ez)
}

type Playing = (pose: Pose, t: number, beat: number, open: number) => void
// Everything here sways once per bar.
const sway = (pose: Pose, beat: number, wide: number) => {
  const s = Math.sin(beat * bar / 2 + .5)
  turn(pose, 0, 0, .04 * s * wide, -.03 * s * wide)
  turn(pose, 1, .04 + .02 * Math.cos(beat * bar) * wide, .06 * s * wide, .05 * s * wide)
  turn(pose, 2, .05 + .05 * Math.cos(beat * bar) * wide, -.1 * s, -.06 * s * wide)
  pose.shift = .022 * s * wide
}
export const acts = {
  // Behind the double bass, which rests against the left hip.
  bass(pose, _, beat) {
    const { since, pitch } = heard.bass(beat), still = resting(beat), pull = still ? 0 : Math.exp(-since * 4)
    sway(pose, beat, still ? .2 : 1)
    turn(pose, 0, .03, .1, 0)
    pose.turns[3]! += .1 + .5 * bow(beat)
    pose.turns[4]! += .14
    pose.turns[6]! += .1
    pose.turns[7]! += .2
    // The left hand goes down the neck for higher notes; the right one pulls the string sideways.
    finger(pose, 1, .035, 1.57 - (pitch + 29) * .016, .1, .7, -.6, -.4)
    if (still) finger(pose, 0, -.2, 1.16, .13, -.8, -.5, -.1)
    else finger(pose, 0, -.05 - .06 * pull, 1.0 + .02 * pull, .2 + .03 * pull, -.9, -.2, -.3)
  },
  // The guitar hangs across the chest with its neck to the left.
  guitar(pose, t, beat) {
    const { since, pitch, count } = heard.guitar(beat), still = resting(beat), brush = still ? 0 : Math.exp(-since * 5) * (count % 2 ? 1 : -1)
    sway(pose, beat, still ? .2 : .8)
    pose.turns[3]! += .06 + .45 * bow(beat)
    // He looks at his left hand now and then.
    pose.turns[6]! += .12
    pose.turns[7]! += .3 * Math.max(0, Math.sin(t * .45))
    if (still) reach(pose, 0, -.12, 1.12, .3, -.9, -.2, -.3)
    else reach(pose, 0, -.02 - .012 * brush, 1.1 + .035 * brush, .285, -.9, .1, -.35)
    reach(pose, 1, .37 - .045 * Math.sin(Math.floor(pitch / 3) * 2.1), 1.14, .215, .35, -.9, -.2)
  },
  // The bellows open and close; the right hand walks along the keys.
  accordion(pose, _, beat, open) {
    const { since, pitch } = heard.accordion(beat), still = resting(beat), press = still ? 0 : Math.exp(-since * 5)
    sway(pose, beat, still ? .3 : 1.5)
    pose.turns[3]! += -.03 + .5 * bow(beat)
    pose.turns[7]! -= .12
    reach(pose, 0, -.235, 1.2 - (pitch + 6) * .01, .335 - .012 * press, -.8, -.55, -.3)
    reach(pose, 1, farSide(open), 1.13, .2, .75, -.6, -.35)
  },
  // Listening, with the head and one foot in the music.
  listen(pose, t, beat) {
    const s = Math.sin(beat * bar / 2 + pose.side)
    if (pause(beat) > .4) { acts.clap(pose, t); return }
    pose.turns[5]! += .035 * s
    pose.turns[8]! += .08 * s
    pose.turns[6]! += .035 * Math.cos(beat * bar)
  },
  clap(pose, t) {
    const wide = .035 + .1 * Math.abs(Math.sin(t * 8.6 + pose.side)), up = .02 * Math.sin(t * 1.3)
    pose.turns[3]! -= .04
    reach(pose, 0, -wide, 1.22 + up, .31, -.7, -.7, 0)
    reach(pose, 1, wide, 1.22 + up, .31, .7, -.7, 0)
  },
  // Two who dance face to face: the right hand on the back of the other, the left one holding hands.
  waltz(pose, t, beat) {
    if (pause(beat) > .4) { acts.clap(pose, t); return }
    lilt(pose, beat)
    touch(pose, 0, -.17, 1.18, .5, -.9, .1, .2)
    touch(pose, 1, .5, 1.3, .27, .4, -.9, -.2)
  },
  // The one who follows: the left hand on a shoulder.
  turned(pose, t, beat) {
    if (pause(beat) > .4) { acts.clap(pose, t); return }
    lilt(pose, beat)
    touch(pose, 0, -.5, 1.3, .27, -.4, -.9, -.2)
    touch(pose, 1, .19, 1.42, .42, .9, -.3, .2)
  },
  // Nobody dances like a child.
  dance(pose, t, beat) {
    if (pause(beat) > .4) { acts.clap(pose, t); return }
    const step = beat * Math.PI, s = Math.sin(step)
    turn(pose, 0, 0, .3 * s, .1 * s)
    turn(pose, 1, .05, -.35 * s, -.12 * s)
    turn(pose, 2, -.1, .1 * s, .14 * s)
    pose.sink = -.05 + .05 * Math.abs(Math.cos(step))
    pose.shift = .05 * s
    for (const [side, leg] of [[-1, 7], [1, 9]] as const) {
      const lift = Math.max(0, side * s)
      turn(pose, leg, -.75 * lift - .25, 0, side * .1)
      turn(pose, leg + 1, .95 * lift + .3, 0, 0)
    }
    reach(pose, 0, -.36 - .06 * s, 1.55 + .12 * s, .12, -1, -.2, -.2)
    reach(pose, 1, .36 - .06 * s, 1.55 - .12 * s, .12, 1, -.2, -.2)
  },
} satisfies Record<string, Playing>
// Up on the toes and down, three steps per bar.
function lilt(pose: Pose, beat: number) {
  const step = beat * Math.PI, s = Math.sin(step)
  turn(pose, 0, 0, 0, .03 * s)
  turn(pose, 1, -.04, 0, .04 * Math.sin(beat * bar / 2))
  turn(pose, 2, -.02, .25, .05)
  pose.sink = -.02 + .014 * Math.cos(beat * bar)
  pose.shift = .02 * s
  for (const [side, leg] of [[-1, 7], [1, 9]] as const) {
    const lift = Math.max(0, side * s) * pose.step
    turn(pose, leg, -.42 * lift - .06, 0, side * .03)
    turn(pose, leg + 1, .6 * lift + .1, 0, 0)
  }
}
export type ActName = keyof typeof acts
// The clock of whoever is there for the music: where the tune is and how far open the bellows are.
export type Clock = { beat: number, open: number, on?: boolean, quiet?: boolean }
// One of these for one person, who may be sitting on something. Nothing is created on every frame.
export const doing = (name: ActName, clock: Clock, seat?: { height: number, scale: number }): Act => (pose, t) => {
  if (seat) sit(pose, seat.height, seat.scale, t)
  acts[name](pose, t, clock.beat, clock.open)
}
// How far open the bellows are, 0..1: two bars out and two bars in, and shut while they keep quiet.
export const bellows = (beat: number) => { const { left } = heard.accordion(beat); return left < -.5 ? .1 : .16 + .84 * (.5 - .5 * Math.cos(beat * bar / 4)) }
