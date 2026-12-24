import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point, Terrain } from '../core/contracts'

type Kind = 'cone' | 'box' | 'ball'
// Light things left around town. They never block the way: they get knocked about.
const layout: readonly [Kind, number, number][] = [
  ['cone', 3.3, 31], ['cone', 3.5, 29.4], ['cone', 3.3, 27.8], ['cone', -3.2, -13.6], ['cone', -3.3, -12],
  ['cone', 15.2, -26.6], ['cone', 16.9, -26.8], ['cone', 41, 20], ['cone', 41.1, 21.8],
  ['box', -4.2, 9.4], ['box', -4.3, 8.7], ['box', -3.7, 9], ['box', 21.6, -21.4], ['box', 22.2, -21.2], ['box', 21.9, -20.7],
  ['box', 40.6, -3], ['box', 40.9, -2.3],
  // The port, the market, the fair, the beach, the airfield, the start of the descent, the barn and the drive-in.
  ['box', 379.6, -6.2], ['box', 380.2, -6], ['box', 379.9, -5.5], ['box', 401, -13.6], ['box', 401.6, -13.4], ['box', 422.8, -13.8], ['box', 360, -13.5], ['ball', 392, -12.8],
  ['box', 415, 15.6], ['box', 415.5, 15.1], ['box', 424.4, 15.4], ['ball', 361, 24], ['ball', 351, 15.5],
  ['ball', 248, 286], ['ball', 259, 283], ['ball', 262.6, 275.6], ['box', 264.6, 282.4], ['box', 264.9, 283.1], ['cone', 250.6, 296], ['cone', 257.4, 296],
  ['ball', 206, -17], ['ball', 219, -21], ['ball', 240.6, -17.6], ['ball', 228, -25], ['ball', 199, -22.4],
  ['cone', 474, 341], ['cone', 474, 346], ['cone', 474, 351], ['cone', 482, 341], ['cone', 482, 356], ['cone', -238, 681], ['cone', -231.5, 682], ['cone', -90, 849.5], ['cone', -86, 858],
  ['box', 117.6, 68.6], ['box', 118.1, 69.2], ['box', 256.6, 409], ['box', 257.2, 408.5], ['cone', 403.4, 250], ['cone', 403.4, 255.4], ['ball', 48, 341], ['ball', 100, 748], ['box', -355, 581.6], ['box', -355.6, 582.2],
  ['ball', 2.6, 11.5], ['ball', 11.5, 7.2], ['ball', 26, -22.6], ['ball', 46.4, 27],
]
const half = { cone: .27, box: .19, ball: .14 } as const
const width = { cone: .17, box: .22, ball: .14 } as const
const up = new Vector3(0, 1, 0)

function paint(geometry: BufferGeometry, color: string) {
  const plain = geometry.index ? geometry.toNonIndexed() : geometry
  const { r, g, b } = new Color(color)
  plain.setAttribute('color', new Float32BufferAttribute(
    Array.from({ length: plain.getAttribute('position').count }, () => [r, g, b]).flat(), 3))
  return plain
}
const shapes: Record<Kind, () => BufferGeometry> = {
  cone: () => mergeGeometries([
    paint(new ConeGeometry(.125, .5, 9).translate(0, .02, 0), '#f0602c'),
    paint(new CylinderGeometry(.062, .083, .1, 9).translate(0, .03, 0), '#fff4dc'),
    paint(new BoxGeometry(.32, .035, .32).translate(0, -.2525, 0), '#c8451f'),
  ]),
  box: () => mergeGeometries([
    paint(new BoxGeometry(.38, .38, .38), '#cf9450'),
    paint(new BoxGeometry(.385, .385, .07), '#f3d592'),
  ]),
  ball: () => {
    const ball = paint(new IcosahedronGeometry(.14, 1), '#fff3dd')
    const color = ball.getAttribute('color')
    const red = new Color('#d8432f')
    // Two-tone panels.
    for (let i = 0; i < color.count; i++) if (Math.floor(i / 3) % 4 === 0) color.setXYZ(i, red.r, red.g, red.b)
    return ball
  },
}

export function createProps(terrain: Pick<Terrain, 'height' | 'resolve'>, random = Math.random) {
  const root = new Group()
  const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const batches = Object.fromEntries((['cone', 'box', 'ball'] as const).map(kind => {
    const mesh = new InstancedMesh(shapes[kind](), material, layout.filter(item => item[0] === kind).length)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    root.add(mesh)
    return [kind, mesh]
  })) as unknown as Record<Kind, InstancedMesh>
  const used = { cone: 0, box: 0, ball: 0 }
  const items = layout.map(([kind, x, z], i) => {
    const home = new Vector3(x, terrain.height({ x, z }) + half[kind], z)
    const facing = new Quaternion().setFromAxisAngle(up, i * 1.7)
    return {
      kind, index: used[kind]++, home, facing, p: home.clone(), q: facing.clone(),
      v: new Vector3(), w: new Vector3(), moving: false, moved: false, ready: 0,
    }
  })
  type Item = typeof items[number]
  const matrix = new Matrix4(), one = new Vector3(1, 1, 1), turn = new Quaternion(), axis = new Vector3()
  function draw(item: Item) {
    const mesh = batches[item.kind]
    mesh.setMatrixAt(item.index, matrix.compose(item.p, item.q, one))
    mesh.instanceMatrix.needsUpdate = true
  }
  items.forEach(draw)

  // The nearest stable pose, and how high the centre sits in it.
  function rest(item: Item) {
    if (item.kind === 'ball') return { height: half.ball, target: item.q }
    axis.copy(up).applyQuaternion(item.q)
    if (item.kind === 'cone') {
      const standing = axis.y > .85
      const goal = standing ? up : axis.clone().setY(.24).normalize()
      return { height: standing ? half.cone : .13, target: turn.setFromUnitVectors(axis, goal).multiply(item.q).clone() }
    }
    // A cube can land on any face.
    let best = axis.clone()
    for (const local of [new Vector3(1, 0, 0), new Vector3(0, 0, 1), up]) {
      const face = local.clone().applyQuaternion(item.q)
      if (face.y < 0) face.negate()
      if (face.y > Math.abs(best.y) || best.y < 0) best = face
    }
    return { height: half.box, target: turn.setFromUnitVectors(best, up).multiply(item.q).clone() }
  }

  // Returns the strength of the hardest hit this frame, 0..1.
  function update(dt: number, rider: Point & { yaw: number, speed: number }) {
    const east = Math.sin(rider.yaw), north = -Math.cos(rider.yaw), pace = Math.abs(rider.speed)
    let hit = 0
    for (const item of items) {
      const dx = item.p.x - rider.x, dz = item.p.z - rider.z
      item.ready -= dt
      const along = dx * east + dz * north, across = -dx * north + dz * east
      const low = item.p.y - terrain.height(item.p) < .7
      if (pace > .3 && low && item.ready <= 0 && Math.abs(along) < .9 + width[item.kind] && Math.abs(across) < .16 + width[item.kind]) {
        const side = Math.sign(across) || 1, way = Math.sign(rider.speed)
        const drive = item.kind === 'ball' ? 1.3 : 1.05, out = side * (.5 + .22 * pace)
        item.v.set(east * way * pace * drive - north * out, .5 + pace * (item.kind === 'ball' ? .32 : .4) * (.8 + .4 * random()),
          north * way * pace * drive + east * out)
        // Tumble forwards, with a twist.
        item.w.set(north * way, side * (random() - .3), -east * way).multiplyScalar(-1.7 * pace)
        item.moving = item.moved = true
        item.ready = .35
        hit = Math.max(hit, Math.min(1, pace / 6))
      }
      if (!item.moving) {
        if (item.moved && dx * dx + dz * dz > 2000) {
          item.p.copy(item.home)
          item.q.copy(item.facing)
          item.moved = false
          draw(item)
        }
        continue
      }
      item.v.y -= 9.81 * dt
      const next = { x: item.p.x + item.v.x * dt, z: item.p.z + item.v.z * dt }
      const { position, blocked } = terrain.resolve(item.p, next, width[item.kind], 'bike')
      if (blocked) {
        item.v.x *= -.35
        item.v.z *= -.35
      }
      item.p.set(position.x, item.p.y + item.v.y * dt, position.z)
      const ball = item.kind === 'ball'
      const { height, target } = rest(item)
      const floor = terrain.height(item.p) + height
      if (item.p.y <= floor) {
        item.p.y = floor
        item.v.y = item.v.y < -.9 ? item.v.y * (ball ? -.6 : -.32) : 0
        if (ball) {
          // Roll with the slope.
          const gx = terrain.height({ x: item.p.x + .3, z: item.p.z }) - terrain.height({ x: item.p.x - .3, z: item.p.z })
          const gz = terrain.height({ x: item.p.x, z: item.p.z + .3 }) - terrain.height({ x: item.p.x, z: item.p.z - .3 })
          item.v.x -= gx / .6 * 5 * dt
          item.v.z -= gz / .6 * 5 * dt
          item.w.set(item.v.z, 0, -item.v.x).divideScalar(half.ball)
        }
        const flat = Math.hypot(item.v.x, item.v.z)
        const slower = Math.max(0, flat - (ball ? 1.6 : 6.5) * dt) / (flat || 1)
        item.v.x *= slower
        item.v.z *= slower
        if (!ball) {
          item.w.multiplyScalar(Math.exp(-7 * dt))
          item.q.slerp(target, 1 - Math.exp(-(flat < 1.5 ? 12 : 3) * dt))
        }
        if (flat * slower < .02 && !item.v.y && (ball || item.q.angleTo(target) < .01)) item.moving = false
      }
      const spin = item.w.length()
      if (spin > .01) item.q.premultiply(turn.setFromAxisAngle(axis.copy(item.w).divideScalar(spin), spin * dt)).normalize()
      draw(item)
    }
    return hit
  }
  return { root, update, items }
}
