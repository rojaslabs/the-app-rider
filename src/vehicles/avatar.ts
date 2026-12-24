import {
  Box3, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Object3D,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { clips, type Frame, type Quad, type Triple } from './gait'
import type { Stance } from './rider'

// Skinned courier made with MPFB. Riding and dismounting are solved with inverse kinematics;
// standing, walking and running follow the baked animator clips in `gait`.
const url = new URL('./courier.glb', import.meta.url).href
const height = 1.74
const fingers = ['index', 'middle', 'ring', 'pinky', 'thumb']

let source: Promise<Object3D> | undefined

export async function loadAvatar() {
  source ??= new GLTFLoader().loadAsync(url).then(g => g.scene)
  return createAvatar(clone(await source))
}

function createAvatar(model: Object3D) {
  const group = new Group()
  // The model faces +Z and the game's rider faces -Z.
  model.rotation.y = Math.PI
  group.add(model)
  model.traverse(part => {
    if (!(part instanceof Mesh)) return
    part.castShadow = part.receiveShadow = true
    part.frustumCulled = false
    const material = (part.material as MeshStandardMaterial).clone()
    material.metalness = 0
    material.roughness = .82
    // Hair and brows are cut-out cards.
    if (material.transparent) {
      material.transparent = false
      material.depthWrite = true
      material.alphaTest = .4
    }
    part.material = material
  })

  const bone = (name: string) => model.getObjectByName(name)!
  const nodes: Object3D[] = []
  model.traverse(node => nodes.push(node))
  const rest = nodes.map(node => ({ p: node.position.clone(), q: node.quaternion.clone() }))
  function reset() {
    nodes.forEach((node, i) => { node.position.copy(rest[i]!.p); node.quaternion.copy(rest[i]!.q) })
  }

  model.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(model, true)
  model.scale.multiplyScalar(height / (bounds.max.y - bounds.min.y))
  model.updateMatrixWorld(true)
  const world = (node: Object3D) => node.getWorldPosition(new Vector3())
  const turn = (node: Object3D) => node.getWorldQuaternion(new Quaternion())

  const pelvis = bone('pelvis'), spine = bone('spine_01'), neck = bone('neck_01'), head = bone('head')
  const headRest = turn(head)
  const back = [spine, bone('spine_02'), bone('spine_03')]
  const pelvisRest = turn(pelvis), chestRest = turn(back[2]!), pelvisHome = world(pelvis)
  const limbs = ['l', 'r'].map(s => {
    const foot = bone(`foot_${s}`)
    return {
      upper: bone(`upperarm_${s}`), lower: bone(`lowerarm_${s}`), hand: bone(`hand_${s}`),
      knuckle: bone(`middle_01_${s}`), thigh: bone(`thigh_${s}`), shin: bone(`calf_${s}`), foot,
      footRest: turn(foot), ankle: world(foot).y,
      fingers: fingers.flatMap(name => [1, 2, 3].map(i => ({ joint: bone(`${name}_0${i}_${s}`), thumb: name === 'thumb' }))),
    }
  })

  // Rotate `node` so the segment towards `tip` points along `direction` (world space).
  function aim(node: Object3D, tip: Object3D, direction: Vector3) {
    node.updateWorldMatrix(true, true)
    const from = world(tip).sub(world(node)).normalize()
    const goal = new Quaternion().setFromUnitVectors(from, direction.clone().normalize()).multiply(turn(node))
    orient(node, goal)
  }
  function orient(node: Object3D, goal: Quaternion) {
    node.quaternion.copy(turn(node.parent!).invert().multiply(goal))
    node.updateWorldMatrix(false, true)
  }
  function reach(a: Vector3, b: Vector3, first: number, second: number, pole: Vector3) {
    const line = b.clone().sub(a)
    const length = Math.min(first + second - .001, Math.max(Math.abs(first - second) + .001, line.length()))
    line.normalize()
    const along = (first ** 2 - second ** 2 + length ** 2) / (2 * length)
    const bend = pole.clone().addScaledVector(line, -pole.dot(line)).normalize()
    const middle = a.clone().addScaledVector(line, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, first ** 2 - along ** 2)))
    return [middle, a.clone().addScaledVector(line, length)] as const
  }
  // Two-bone solve from `root` through `middle` to `end`.
  function chain(root: Object3D, middle: Object3D, end: Object3D, target: Vector3, pole: Vector3) {
    const start = world(root)
    const [joint, tip] = reach(start, target, start.distanceTo(world(middle)),
      world(middle).distanceTo(world(end)), pole)
    aim(root, middle, joint.clone().sub(start))
    aim(middle, end, tip.sub(world(middle)))
  }

  // Ease across the switch between solved poses and clips.
  let kind = '', since = -Infinity
  const held = rest.map(r => ({ p: r.p.clone(), q: r.q.clone() }))
  const shown = rest.map(r => ({ p: r.p.clone(), q: r.q.clone() }))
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

  function walk(phase: number, gait: number, time: number) {
    reset()
    group.updateWorldMatrix(true, true)
    const frame = sample(phase, gait, time)
    const space = turn(group)
    // Clip rotations are offsets from rest, expressed in rider space.
    const apply = (node: Object3D, delta: Quad, base: Quaternion) =>
      orient(node, space.clone().multiply(new Quaternion(...delta)).multiply(base))
    const way = (d: Triple) => new Vector3(...d).applyQuaternion(space)
    const leg = pelvisHome.y * .92
    const home = group.worldToLocal(world(pelvis)).add(new Vector3(...frame.hips).multiplyScalar(leg))
    pelvis.position.copy(pelvis.parent!.worldToLocal(group.localToWorld(home)))
    pelvis.updateWorldMatrix(false, true)
    apply(pelvis, frame.pelvis, pelvisRest)
    apply(back[2]!, frame.chest, chestRest)
    apply(head, frame.head, headRest)
    limbs.forEach((limb, i) => {
      const side = frame.sides[i]!
      aim(limb.upper, limb.lower, way(side.upper))
      aim(limb.lower, limb.hand, way(side.fore))
      aim(limb.thigh, limb.shin, way(side.thigh))
      aim(limb.shin, limb.foot, way(side.shin))
      apply(limb.foot, side.foot, limb.footRest)
      // Fingers rest slightly curled.
      const axis = way([0, 0, 1])
      for (const { joint, thumb } of limb.fingers)
        if (!thumb) orient(joint, new Quaternion().setFromAxisAngle(axis, (i ? -1 : 1) * (.16 + .4 * Math.max(0, gait - 1))).multiply(turn(joint)))
    })
    settle('clips')
  }

  function pose({ hip, chest, feet, hands }: Stance, grip: boolean) {
    reset()
    group.updateWorldMatrix(true, true)
    const space = turn(group)
    const global = (v: Vector3) => group.localToWorld(v.clone())
    const way = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(space)
    const shift = global(hip).sub(world(pelvis))
    pelvis.position.copy(pelvis.parent!.worldToLocal(world(pelvis).add(shift)))
    pelvis.updateWorldMatrix(false, true)
    const lean = chest.clone().sub(hip).normalize()
    // Spread the lean over the vertebrae so the back curves instead of hinging.
    const bent = lean.clone().applyQuaternion(space)
    aim(back[0]!, back[1]!, bent.clone().add(way(0, .1, .22)))
    aim(back[1]!, back[2]!, bent)
    aim(back[2]!, neck, bent.clone().add(way(0, .05, -.2)))
    // Keep the eyes on the road while the back leans.
    orient(head, space.clone().multiply(headRest).premultiply(
      new Quaternion().setFromAxisAngle(way(1, 0, 0), lean.z * .25)))
    limbs.forEach((limb, i) => {
      const side = i ? 1 : -1
      const palm = global(hands[i]!)
      // Aim the wrist a little short of the grip so the palm lands on it.
      const wrist = palm.clone().addScaledVector(world(limb.upper).sub(palm).normalize(), .07)
      chain(limb.upper, limb.lower, limb.hand, wrist, way(side * .7, -.35, .75))
      if (grip) {
        aim(limb.hand, limb.knuckle, way(-side * .1, -.35, -1))
        const axis = way(1, 0, 0)
        for (const { joint, thumb } of limb.fingers) {
          orient(joint, new Quaternion().setFromAxisAngle(axis, thumb ? -.25 : -.75).multiply(turn(joint)))
        }
      }
      const sole = global(feet[i]!.clone().setY(feet[i]!.y - .08 + limb.ankle))
      chain(limb.thigh, limb.shin, limb.foot, sole, way(side * .12, 0, -1))
      orient(limb.foot, space.clone().multiply(limb.footRest))
    })
    settle('solved')
  }

  return { group, pose, walk }
}
export type Avatar = Awaited<ReturnType<typeof loadAvatar>>
