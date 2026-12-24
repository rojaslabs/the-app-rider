import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial,
  PlaneGeometry, Quaternion, SRGBColorSpace, Vector3, type BufferGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point, Terrain } from '../core/contracts'
import { shortcuts } from '../data/shortcuts'
import { gateways, postsOf } from './gateways'
import { closed } from './terrain'

// The only things painted like this are the gates and the mark over a destination.
const coral = '#ff6245', wood = ['#8f7c66', '#a08c74', '#7d6b58', '#968470'], cut = '#d9b98c'
const tall = 1.55, thick = .05, top = 3.3, arm = 2.7 // the lintel reaches beyond the right-hand post
const hidden = new Matrix4().makeScale(0, 0, 0), up = new Vector3(0, 1, 0), one = new Vector3(1, 1, 1)

function painted(geometry: BufferGeometry, color: string) {
  const plain = geometry.index ? geometry.toNonIndexed() : geometry, { r, g, b } = new Color(color)
  plain.deleteAttribute('uv')
  plain.setAttribute('color', new Float32BufferAttribute(Array.from({ length: plain.getAttribute('position').count }, () => [r, g, b]).flat(), 3))
  return plain
}
const block = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) => painted(new BoxGeometry(w, h, d).translate(x, y, z), color)

// A worn plank with its share of the stripe: a chipped top, split ends and paint that has come off.
function board() {
  const w = .66, low = -tall / 2, tip = new BoxGeometry(w, .34, thick).translate(0, .61, 0), at = tip.getAttribute('position')
  for (let i = 0; i < at.count; i++) if (at.getY(i) > .6) at.setY(i, at.getY(i) - (at.getX(i) > 0 ? .13 : 0))
  return mergeGeometries([
    block(w, .86, thick, 0, low + .43, 0, wood[0]!),
    block(w, .42, thick + .012, 0, low + 1.03, 0, coral),
    painted(tip, wood[1]!),
    // A gap between two old boards nailed side by side, and bare wood under the paint.
    block(.022, 1.4, thick + .016, -.09, -.03, 0, '#54473a'),
    block(.15, .05, thick + .02, .2, low + 1.17, 0, wood[1]!), block(.07, .09, thick + .02, -.24, low + .9, 0, wood[0]!), block(.1, .03, thick + .02, .05, low + 1, 0, wood[3]!),
    block(.03, .5, thick + .014, .22, low + .28, 0, wood[2]!),
  ])
}
const rail = (length: number) => mergeGeometries([block(length, .13, .045, 0, 0, 0, wood[2]!), ...[-.42, 0, .42].map(k => block(.035, .035, .06, k * length, 0, 0, '#4d4a48'))])

type Piece = { kind: 'board' | 'rail', index: number, leaf: -1 | 1, u: number, y: number, off: number, roll: number }
// Twelve pieces: two leaves with three planks, two rails and a brace each.
const pieces: readonly Piece[] = ([-1, 1] as const).flatMap((leaf, k): Piece[] => [
  ...[0, 1, 2].map((i): Piece => ({ kind: 'board', index: k * 3 + i, leaf, u: .37 + i * .735, y: tall / 2 + .1 + [.02, -.03, .015][i]! * leaf, off: 0, roll: [.012, -.02, .008][i]! })),
  { kind: 'rail', index: k * 3, leaf, u: 1.1, y: .42, off: .055, roll: 0 },
  { kind: 'rail', index: k * 3 + 1, leaf, u: 1.1, y: 1.38, off: .055, roll: 0 },
  { kind: 'rail', index: k * 3 + 2, leaf, u: 1.1, y: .9, off: .06, roll: .41 },
])
const reach = { board: tall / 2, rail: 1.05 }

function lettering(text: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 144
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#6b4a2f'
  ctx.fillRect(0, 0, 768, 144)
  // Grain, a carved frame and letters filled with cream.
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = i % 2 ? '#7a5637' : '#5e4028'
    ctx.fillRect(0, i * 5.6 + 2 * Math.sin(i * 5), 768, 1.5 + Math.abs(Math.sin(i * 3)) * 1.5)
  }
  ctx.strokeStyle = '#e9d3a4'
  ctx.lineWidth = 5
  ctx.strokeRect(12, 12, 744, 120)
  ctx.fillStyle = '#fff1cf'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 78px Georgia, serif'
  ctx.fillText(text, 384, 76, 700)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return map
}

const splinters = 34, puffs = 16
export type Blow = { speed: number, way: number, aside: number }

// Gates of the shortcuts: closed, trembling, flying in pieces, or just two posts and a name.
export function createGates(terrain: Pick<Terrain, 'height'>, open: ReadonlySet<string>, random = Math.random) {
  const root = new Group(), material = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  // The paint keeps some of its colour in the shade and after dark: it has to be seen from the road.
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * smoothstep(.5, .75, vColor.r - vColor.g) * .32;')
  }
  const shapes = { board: board(), rail: rail(2.1) }
  const matrix = new Matrix4(), turn = new Quaternion(), spare = new Quaternion(), axis = new Vector3(), place = new Vector3()
  closed.length = 0

  const gates = gateways.map((gate, n) => {
    const right = new Vector3(Math.cos(gate.yaw), 0, Math.sin(gate.yaw)), ahead = new Vector3(Math.sin(gate.yaw), 0, -Math.cos(gate.yaw))
    const group = new Group(), posts = postsOf(gate), feet = posts.map(p => terrain.height(p)) as [number, number], middle = terrain.height(gate)
    group.name = 'gate'
    const batches = { board: new InstancedMesh(shapes.board, material, 6), rail: new InstancedMesh(shapes.rail, material, 6) }
    for (const [kind, mesh] of Object.entries(batches)) {
      mesh.name = kind
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      // The same planks never have quite the same colour.
      for (let i = 0; i < 6; i++) mesh.setColorAt(i, new Color().setScalar([1, .9, 1.06, .94, 1.04, .88][(i + n) % 6]!))
    }
    // Posts and lintel, in the frame of the gate: x to the right, z against its yaw.
    const beam = Math.max(...feet) + top, wide = gate.half * 2 + 1
    const frame = new Mesh(mergeGeometries([
      ...feet.flatMap((y, i) => {
        const x = (i ? 1 : -1) * (gate.half + .12), h = beam - y + .1
        return [painted(new CylinderGeometry(.115, .145, h + .4, 7).translate(x, y - .4 + (h + .4) / 2, 0), wood[2]!), painted(new CylinderGeometry(.15, .16, .09, 7).translate(x, beam + .17, 0), '#5f5142'),
          painted(new BoxGeometry(.08, .72, .08).rotateZ((i ? -1 : 1) * Math.PI / 4).translate(x - (i ? 1 : -1) * .27, beam - .28, 0), wood[3]!)]
      }),
      block(wide + arm, .17, .2, arm / 2, beam, 0, wood[0]!), block(wide + arm - .5, .05, .24, arm / 2, beam + .1, 0, wood[1]!),
    ]), material)
    frame.position.set(gate.x, 0, gate.z)
    frame.rotation.y = -gate.yaw
    frame.castShadow = frame.receiveShadow = true
    frame.name = 'frame'
    // The name hangs beside the way, clear of the camera, and can be read from both sides.
    const sign = new Group(), beside = gate.half + 1.62
    sign.position.set(gate.x + right.x * beside, beam - .06, gate.z + right.z * beside)
    sign.rotation.set(0, -gate.yaw, 0, 'YXZ')
    const drop = .5, plate = new Mesh(mergeGeometries([block(2.42, .52, .06, 0, -drop, 0, '#5e4028'), ...[-1, 1].map(s => block(.03, .28, .03, s * .95, -.13, 0, '#4d4a48'))]), material)
    plate.castShadow = true
    sign.add(plate)
    if (typeof document !== 'undefined') {
      const map = lettering(shortcuts.find(o => o.id === gate.id)!.name), paint = new MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .2 })
      for (const side of [0, Math.PI]) {
        const face = new Mesh(new PlaneGeometry(2.36, .46), paint)
        face.position.set(0, -drop, side ? -.034 : .034)
        face.rotation.y = side
        sign.add(face)
      }
    }
    group.add(batches.board, batches.rail, frame, sign)
    root.add(group)
    const parts = pieces.map(piece => ({ piece, p: new Vector3(), q: new Quaternion(), v: new Vector3(), w: new Vector3(), lying: 0 }))
    return { gate, right, ahead, group, feet, middle, batches, sign, parts, whole: !open.has(gate.id), shake: Infinity, age: Infinity, way: 1, flying: false, named: true, gone: open.has(gate.id) }
  })
  type Gate = typeof gates[number]

  // Two leaves on their hinges, ajar by `swing` radians.
  function hang(o: Gate, swing: number) {
    for (const part of o.parts) {
      const { leaf, u, y, off, roll } = part.piece, angle = -leaf * swing
      const foot = o.feet[leaf < 0 ? 0 : 1], slope = (o.middle - foot) / o.gate.half
      place.copy(o.right).multiplyScalar(leaf).applyAxisAngle(up, angle)
      part.p.set(o.gate.x, foot + y + slope * u, o.gate.z).addScaledVector(o.right, leaf * o.gate.half).addScaledVector(place, -u)
      axis.copy(o.ahead).applyAxisAngle(up, angle)
      part.p.addScaledVector(axis, off)
      // Local x runs to the right, z against the yaw. It leans with the ground and sags a little.
      part.q.setFromAxisAngle(up, angle - o.gate.yaw).multiply(spare.setFromAxisAngle(axis.set(0, 0, 1), roll * leaf - Math.atan(slope) * leaf))
      draw(o, part)
    }
  }
  function draw(o: Gate, { piece: { kind, index }, p, q }: Gate['parts'][number]) {
    o.batches[kind].setMatrixAt(index, matrix.compose(p, q, one))
    o.batches[kind].instanceMatrix.needsUpdate = true
  }
  const show = (o: Gate) => { o.batches.board.visible = o.batches.rail.visible = !o.gone }
  for (const o of gates) {
    if (o.whole) closed.push(o.gate)
    o.sign.visible = !o.whole
    hang(o, 0)
    show(o)
  }

  // Slivers and dust of the last blow, shared by every gate.
  const chips = new InstancedMesh(new BoxGeometry(.035, .02, .2), new MeshLambertMaterial({ flatShading: true }), splinters)
  const cloud = new InstancedMesh(new IcosahedronGeometry(1), new MeshLambertMaterial({ color: '#dccbab', flatShading: true, transparent: true, opacity: .5, depthWrite: false }), puffs)
  const bits = Array.from({ length: splinters + puffs }, (_, i) => ({ dusty: i >= splinters, p: new Vector3(), v: new Vector3(), w: new Vector3(), q: new Quaternion(), age: 1, life: 1, size: 1 }))
  bits.forEach((bit, i) => {
    if (bit.dusty) cloud.setMatrixAt(i - splinters, hidden)
    else { chips.setMatrixAt(i, hidden); chips.setColorAt(i, new Color(i % 5 ? i % 2 ? cut : wood[1]! : coral)) }
  })
  chips.frustumCulled = cloud.frustumCulled = false
  chips.castShadow = true
  chips.visible = cloud.visible = false
  root.add(chips, cloud)
  function scatter(o: Gate, { speed, way, aside }: Blow, share: number) {
    chips.visible = cloud.visible = true
    for (const bit of bits) {
      if (random() > share) continue
      const u = Math.max(-2, Math.min(2, aside + (random() - .5) * 2.6)), burst = bit.dusty ? .3 : .75
      bit.p.set(o.gate.x, o.middle + (bit.dusty ? .1 + .5 * random() : .4 + random()), o.gate.z).addScaledVector(o.right, u)
      bit.v.copy(o.ahead).multiplyScalar(way * speed * share * burst * (.4 + random())).addScaledVector(o.right, (random() - .5) * (bit.dusty ? 2 : 4.5))
      bit.v.y = bit.dusty ? .5 + random() : (1.2 + 3 * random()) * share
      bit.w.set(random() - .5, random() - .5, random() - .5).multiplyScalar(26)
      Object.assign(bit, { age: 0, life: bit.dusty ? .7 + .7 * random() : 1.1 + .8 * random(), size: bit.dusty ? .16 + .24 * random() : .6 + .9 * random() })
    }
  }
  function drift(dt: number) {
    if (!chips.visible) return
    let alive = false
    bits.forEach((bit, i) => {
      if (bit.age >= 1) return
      bit.age = Math.min(1, bit.age + dt / bit.life)
      alive ||= bit.age < 1
      if (bit.dusty) bit.v.multiplyScalar(Math.exp(-2.6 * dt))
      else bit.v.y -= 9.81 * dt
      bit.p.addScaledVector(bit.v, dt)
      const floor = terrain.height(bit.p) + .02
      if (!bit.dusty && bit.p.y < floor) {
        bit.p.y = floor
        bit.v.set(bit.v.x * .3, Math.abs(bit.v.y) * .2, bit.v.z * .3)
        bit.w.multiplyScalar(.3)
      }
      const spin = bit.w.length()
      if (!bit.dusty && spin > .1) bit.q.premultiply(turn.setFromAxisAngle(axis.copy(bit.w).divideScalar(spin), spin * dt))
      const size = bit.size * (bit.dusty ? (.5 + 1.5 * bit.age) * Math.min(1, 2 - 2 * bit.age) : Math.min(1, 5 - 5 * bit.age))
      matrix.compose(bit.p, bit.q, place.setScalar(size))
      if (bit.dusty) cloud.setMatrixAt(i - splinters, matrix)
      else chips.setMatrixAt(i, matrix)
    })
    chips.instanceMatrix.needsUpdate = cloud.instanceMatrix.needsUpdate = true
    chips.visible = cloud.visible = alive
  }

  // Planks tumble ahead of whoever broke them, fall flat and end up beside the way.
  function fly(o: Gate, dt: number) {
    let moving = false
    for (const part of o.parts) {
      const { p, q, v, w } = part
      if (part.lying > 1.2) continue
      moving = true
      v.y -= 9.81 * dt
      p.addScaledVector(v, dt)
      const spin = w.length()
      if (spin > .01) q.premultiply(turn.setFromAxisAngle(axis.copy(w).divideScalar(spin), spin * dt)).normalize()
      // How far its lowest end hangs below the middle.
      axis.set(part.piece.kind === 'board' ? 0 : 1, part.piece.kind === 'board' ? 1 : 0, 0).applyQuaternion(q)
      const hanging = Math.abs(axis.y) * reach[part.piece.kind], floor = terrain.height(p) + .035
      if (p.y < floor + hanging) {
        // The end that touches first turns the rest down.
        if (v.y < 0) v.y = v.y < -1.6 ? -.24 * v.y : Math.max(v.y, -1.1)
        p.y = Math.max(floor, Math.min(floor + hanging, p.y + (floor + hanging - p.y) * Math.min(1, 14 * dt)))
        axis.set(0, 0, 1).applyQuaternion(q)
        const flat = place.copy(up).multiplyScalar(axis.y < 0 ? -1 : 1), e = .5
        flat.x = -(terrain.height({ x: p.x + e, z: p.z }) - terrain.height({ x: p.x - e, z: p.z })) / (2 * e) * flat.y
        flat.z = -(terrain.height({ x: p.x, z: p.z + e }) - terrain.height({ x: p.x, z: p.z - e })) / (2 * e) * flat.y
        turn.setFromUnitVectors(axis, flat.normalize())
        q.premultiply(spare.identity().slerp(turn, 1 - Math.exp(-9 * dt))).normalize()
        w.multiplyScalar(Math.exp(-8 * dt))
        // Nothing is left lying in the way.
        const side = (p.x - o.gate.x) * o.right.x + (p.z - o.gate.z) * o.right.z, out = Math.sign(side) || 1
        const slow = Math.exp(-3.4 * dt)
        v.x *= slow
        v.z *= slow
        const aside = v.x * o.right.x + v.z * o.right.z, wanted = out * Math.min(2.2, Math.max(0, 2.7 - Math.abs(side)) * 3)
        if (aside * out < wanted * out) v.addScaledVector(o.right, wanted - aside)
        if (Math.hypot(v.x, v.z) < .12 && Math.abs(side) > 2.55) part.lying += dt
      }
      draw(o, part)
    }
    o.flying = moving
  }

  return {
    root, gates: gateways,
    // Trembles without giving way. `strength` from 0 to 1.
    shake(id: string, blow: Blow, strength: number) {
      const o = gates.find(({ gate }) => gate.id === id)
      if (!o?.whole) return
      o.shake = 0
      o.way = blow.way * strength
      scatter(o, blow, .16)
    },
    smash(id: string, blow: Blow) {
      const o = gates.find(({ gate }) => gate.id === id)
      if (!o?.whole) return
      o.whole = false
      o.flying = true
      o.way = blow.way
      o.age = 0
      o.named = false
      closed.splice(closed.indexOf(o.gate), 1)
      hang(o, 0)
      for (const part of o.parts) {
        const { leaf, u } = part.piece, side = leaf * (o.gate.half - u), off = side - blow.aside, near = Math.exp(-off * off / 2.4), out = Math.sign(off) || leaf
        // Hardest where the wheel went through, and always to the sides.
        part.v.copy(o.ahead).multiplyScalar(blow.way * blow.speed * (.45 + .6 * near + .25 * random())).addScaledVector(o.right, out * (1.5 + 1.5 * random() + .7 * near))
        part.v.y = 1.5 + 1.6 * random() + 1.4 * near
        part.w.copy(o.right).multiplyScalar(-blow.way * blow.speed * (.5 + .7 * random())).addScaledVector(o.ahead, (random() - .5) * 7).addScaledVector(up, (random() - .5) * 6)
        part.lying = 0
      }
      scatter(o, blow, 1)
    },
    // Returns the shortcut whose sign has just come down, to say its name.
    update(dt: number, seconds: number, rider: Point) {
      let named: string | undefined
      for (const o of gates) {
        const away = Math.hypot(rider.x - o.gate.x, rider.z - o.gate.z)
        o.group.visible = away < 450
        if (o.whole && o.shake < 2.4) {
          o.shake += dt
          hang(o, o.shake < 2.4 ? .24 * o.way * Math.sin(17 * o.shake) * Math.exp(-3.2 * o.shake) : 0)
        }
        if (o.whole) continue
        o.age += dt
        if (o.flying) fly(o, dt)
        if (!o.gone && away > 45 && o.age > 3) { o.gone = true; o.flying = false; show(o) }
        // It drops from behind the lintel and swings until it hangs still.
        const t = o.age - .5
        o.sign.visible = t > 0
        if (t > 0 && !o.named) { o.named = true; named = o.gate.id }
        if (o.sign.visible && away < 120) o.sign.rotation.x = (t < 5 ? 1.9 * o.way * Math.cos(6.2 * t) * Math.exp(-1.7 * t) : 0) + .025 * Math.sin(seconds * 1.3 + o.gate.x)
      }
      drift(dt)
      return named
    },
    dispose() { closed.length = 0 },
    // Where the planks are, for the tests.
    pieces: (id: string) => gates.find(({ gate }) => gate.id === id)!.parts.map(({ p, piece }) => ({ x: p.x, y: p.y, z: p.z, kind: piece.kind })),
  }
}
