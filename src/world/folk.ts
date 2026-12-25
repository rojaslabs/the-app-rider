import { Bone, CanvasTexture, Group, MeshLambertMaterial, SkinnedMesh, Skeleton, Sphere, SRGBColorSpace, Vector3 } from 'three'
import { loft } from '../core/shapes/loft'
import type { Pattern } from './people/cloth'
import { dress, type Hat } from './people/dress'
import { drawBeard, drawHair, hairline, type Hair } from './people/hair'
import { createHead, drawHead, type Face } from './people/head'

// People of the valley, as in an illustrated film: slender bodies, clothes with volume and painted
// faces, on a small skeleton moved by the same few animations. They face +z. Every figure is a single
// mesh with its own painted sheet, so one more neighbour costs one more draw call.
export type Look = {
  height?: number // metres
  build?: number // girth, 1 is average
  shape?: 'broad' | 'curvy'
  child?: boolean
  skin: string
  face?: Face
  hair?: readonly [Hair, string]
  top: readonly [kind: 'shirt' | 'tee' | 'sweater' | 'coat' | 'vest' | 'overalls', color: string, second?: string]
  pattern?: Pattern
  bottom: readonly [kind: 'trousers' | 'shorts' | 'skirt' | 'dress', color: string]
  length?: number // how high the skirt or the coat ends, in metres
  pleats?: number
  print?: Pattern // of the skirt
  jeans?: boolean
  wideLegs?: boolean
  roll?: string // colour of the turned up trouser legs
  tucked?: boolean
  rolled?: boolean // sleeves
  shoes?: string
  boots?: boolean
  socks?: string
  tights?: string
  hat?: readonly [Hat, string]
  band?: string // around the hat
  apron?: string
  belt?: string
  hood?: string // of a coat, by the colour of its lining
  trim?: string // cuffs and pockets
  patch?: string // on the sleeve
  quilted?: boolean
  logo?: string
  bag?: string
  glasses?: string
  beard?: readonly ['full' | 'moustache' | 'goatee', string]
  scarf?: string
  manner?: Manner
  stoop?: number // how much age bends the back, 0..1
}
// How each one stands when there is nothing to do.
export type Manner = 'easy' | 'hips' | 'behind' | 'thinking'

// Bones by number, with what each one hangs from. Arms and legs: first the one on the person's right.
const parents = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9] as const
export const joints: readonly (readonly [number, number, number])[] = [
  [0, .95, 0], [0, 1.06, -.005], [0, 1.47, -.004],
  [-.16, 1.375, -.012], [-.21, 1.12, -.014], [.16, 1.375, -.012], [.21, 1.12, -.014],
  [-.088, .9, 0], [-.096, .49, .004], [.088, .9, 0], [.096, .49, .004],
]

function model(look: Look) {
  const body = loft(), { skin, hair } = look, k = look.child ? 1.36 : 1.14
  const face: Face = look.child ? { size: 1.22, long: .84, cheeks: 1.22, jaw: .94, brows: .8, ...look.face } : { ...look.face }
  const head = createHead(face, k, [0, look.child ? 1.462 : 1.49, 0]), [style, tint] = hair ?? ['none', '#000000']
  const covered = !!look.hat, edge = hairline(style)
  drawHead(body, head, skin, face, style === 'none' ? undefined : tint, edge)
  dress(body, head, look)
  drawHair(body, head, style, tint, covered)
  if (look.beard) drawBeard(body, head, ...look.beard)
  const geometry = body.geometry()
  geometry.boundingSphere = new Sphere(new Vector3(0, .95, 0), 1.7)
  const map = body.canvas && new CanvasTexture(body.canvas)
  if (map) {
    map.flipY = false
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
  }
  return { geometry, map }
}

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

export function createPerson(look: Look) {
  const root = new Group(), tall = look.height ?? (look.child ? 1.2 : 1.7)
  const bones = joints.map(() => new Bone())
  bones.forEach((bone, i) => {
    const [x, y, z] = joints[i]!, parent = parents[i]!, from = joints[parent] ?? [0, 0, 0]
    bone.position.set(x - from[0], y - from[1], z - from[2])
    ;(bones[parent] ?? root).add(bone)
  })
  root.updateMatrixWorld(true)
  const { geometry, map } = model(look), material = new MeshLambertMaterial({ vertexColors: true, ...map ? { map } : {} })
  const mesh = new SkinnedMesh(geometry, material)
  mesh.name = 'person'
  mesh.castShadow = mesh.receiveShadow = true
  root.add(mesh)
  mesh.bind(new Skeleton(bones))
  mesh.boundingSphere = mesh.geometry.boundingSphere
  root.scale.setScalar(tall / 1.74)
  // Where something held with both hands goes.
  const hands = new Group()
  hands.position.set(0, 1.03 - joints[1]![1], .4)
  bones[1]!.add(hands)
  const narrow = look.bottom[0] === 'skirt' || look.bottom[0] === 'dress'
  const goal: Pose = { turns: new Float32Array(joints.length * 3), sink: 0, shift: 0, step: narrow ? .46 : 1, manner: look.manner ?? 'easy', stoop: look.stoop ?? 0, side: tall * 100 % 2 < 1 ? 1 : -1 }, now = goal.turns.slice()
  let sink = 0, shift = 0, started = false, stride = 0
  return {
    root, hands, tall, chest: bones[1]!, triangles: geometry.index!.count / 3,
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
    dispose() { geometry.dispose(); material.dispose(); map?.dispose(); mesh.skeleton.dispose() },
  }
}
export type Person = ReturnType<typeof createPerson>
