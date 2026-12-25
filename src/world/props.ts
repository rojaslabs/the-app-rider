import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point, Terrain } from '../core/contracts'
import { ballMaterial, balls, ballShape, stand, type Ball } from './balls'

type Kind = 'cone' | 'box' | 'crate' | 'ball'
// Light things left around town. They never block the way: they get knocked about.
const layout: readonly (readonly [Exclude<Kind, 'ball'>, number, number] | readonly ['ball', number, number, Ball])[] = [
  ['cone', 3.3, 31], ['cone', 3.5, 29.4], ['cone', 3.3, 27.8], ['cone', -3.2, -13.6], ['cone', -3.3, -12],
  ['cone', 15.2, -26.6], ['cone', 16.9, -26.8], ['cone', 41, 20], ['cone', 41.1, 21.8],
  ['box', -4.2, 9.4], ['box', -4.3, 8.7], ['box', -3.7, 9], ['box', 21.6, -21.4], ['box', 22.2, -21.2], ['box', 21.9, -20.7],
  ['box', 40.6, -3], ['box', 40.9, -2.3],
  // The port, the market, the fair, the beach, the airfield, the start of the descent, the barn and the drive-in.
  ['box', 379.6, -6.2], ['box', 380.2, -6], ['box', 379.9, -5.5], ['box', 401, -13.6], ['box', 401.6, -13.4], ['box', 422.8, -13.8], ['box', 360, -13.5], ['ball', 392, -12.8, 'soccer'],
  ['box', 415, 15.6], ['box', 415.5, 15.1], ['box', 424.4, 15.4], ['ball', 361, 24, 'basket'], ['ball', 351, 15.5, 'soccer'],
  ['ball', 248, 286, 'basket'], ['ball', 259, 283, 'volley'], ['ball', 262.6, 275.6, 'soccer'], ['box', 264.6, 282.4], ['box', 264.9, 283.1], ['cone', 250.6, 296], ['cone', 257.4, 296],
  ['ball', 206, -17, 'volley'], ['ball', 219, -21, 'soccer'], ['ball', 240.6, -17.6, 'volley'], ['ball', 228, -25, 'volley'], ['ball', 199, -22.4, 'basket'],
  ['cone', 474, 341], ['cone', 474, 346], ['cone', 474, 351], ['cone', 482, 341], ['cone', 482, 356], ['cone', -238, 681], ['cone', -231.5, 682], ['cone', -90, 849.5], ['cone', -86, 858],
  ['box', 117.6, 68.6], ['box', 118.1, 69.2], ['box', 256.6, 409], ['box', 257.2, 408.5], ['cone', 403.4, 250], ['cone', 403.4, 255.4], ['ball', 48, 341, 'soccer'], ['ball', 100, 748, 'volley'], ['box', -355, 581.6], ['box', -355.6, 582.2],
  ['ball', 2.6, 11.5, 'soccer'], ['ball', 11.5, 7.2, 'basket'], ['ball', 26, -22.6, 'volley'], ['ball', 46.4, 27, 'soccer'],
  ['ball', 9.4, 9.6, 'rugby'], ['ball', 254.4, 279.4, 'rugby'], ['ball', 212, -23.4, 'rugby'],
  // Isla Brisa: fruit crates in Mercado de los Colores, urban boxes & cones on corners, balls in Plaza and Playa Brisa.
  ['crate', 97.4, -228], ['crate', 97.5, -221], ['crate', 97.4, -210], ['crate', 97.5, -198],
  ['crate', 102.6, -225], ['crate', 102.5, -216], ['crate', 102.6, -204], ['crate', 102.5, -196],
  ['box', 32.5, -201], ['box', 32.9, -200.4], ['box', -39.5, -220], ['box', -39.2, -219.4],
  ['box', 33, -276], ['box', 84, -280], ['box', -20, -298], ['box', -19.5, -297.4],
  ['cone', 16.5, -246.5], ['cone', 16.5, -248], ['cone', 78.5, -245], ['cone', -25.5, -245],
  ['cone', 28.5, -319], ['cone', 28.5, -317.4],
  ['ball', 1.8, -210, 'soccer'], ['ball', -9.4, -207, 'basket'], ['ball', 100.8, -198, 'volley'],
  ['ball', 193, -263, 'volley'], ['ball', 199, -267, 'volley'], ['ball', 186, -248, 'soccer'], ['ball', 204, -246, 'volley'],
  // Extra balls & crates across Playa Brisa and the new green parks of Isla Brisa.
  ['ball', 189, -212, 'volley'], ['ball', 195, -216, 'volley'], ['ball', 176, -272, 'soccer'], ['ball', 200, -284, 'rugby'],
  ['ball', 72, -336, 'soccer'], ['ball', -58, -158, 'basket'], ['ball', 78, -158, 'volley'], ['ball', -96, -248, 'soccer'],
  ['box', 164, -226], ['box', 164.6, -225.4], ['crate', 162.5, -231],
]
const half = { cone: .27, box: .19, crate: .2 } as const
const width = { cone: .17, box: .22, crate: .24 } as const
const up = new Vector3(0, 1, 0)

function paint(geometry: BufferGeometry, color: string) {
  const plain = geometry.index ? geometry.toNonIndexed() : geometry
  const { r, g, b } = new Color(color)
  plain.setAttribute('color', new Float32BufferAttribute(
    Array.from({ length: plain.getAttribute('position').count }, () => [r, g, b]).flat(), 3))
  return plain
}
const shapes: Record<Exclude<Kind, 'ball'>, () => BufferGeometry> = {
  cone: () => mergeGeometries([
    paint(new ConeGeometry(.125, .5, 9).translate(0, .02, 0), '#f0602c'),
    paint(new CylinderGeometry(.062, .083, .1, 9).translate(0, .03, 0), '#fff4dc'),
    paint(new BoxGeometry(.32, .035, .32).translate(0, -.2525, 0), '#c8451f'),
  ]),
  box: () => mergeGeometries([
    paint(new BoxGeometry(.38, .38, .38), '#cf9450'),
    paint(new BoxGeometry(.385, .385, .07), '#f3d592'),
  ]),
  crate: () => mergeGeometries([
    paint(new BoxGeometry(.44, .32, .36).translate(0, -.04, 0), '#b67e46'),
    paint(new BoxGeometry(.46, .06, .38).translate(0, -.15, 0), '#8f5e34'),
    paint(new BoxGeometry(.46, .06, .38).translate(0, .06, 0), '#8f5e34'),
    paint(new BoxGeometry(.13, .13, .13).translate(-.11, .14, -.06), '#e0533c'),
    paint(new BoxGeometry(.13, .13, .13).translate(.05, .15, -.04), '#f2b838'),
    paint(new BoxGeometry(.12, .12, .12).translate(.12, .13, .08), '#78b842'),
    paint(new BoxGeometry(.12, .12, .12).translate(-.06, .14, .08), '#f2b838'),
  ]),
}

export function createProps(terrain: Pick<Terrain, 'height' | 'resolve'>, random = Math.random) {
  const root = new Group()
  const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  const batches = new Map<string, InstancedMesh>(), used = new Map<string, number>()
  const model = ([kind, , , ball]: typeof layout[number]) => ball ?? kind
  for (const name of ['cone', 'box', 'crate', ...Object.keys(balls) as Ball[]] as const) {
    const round = name !== 'cone' && name !== 'box' && name !== 'crate'
    const mesh = new InstancedMesh(round ? ballShape(name) : shapes[name](), round ? ballMaterial(name) : material, layout.filter(item => model(item) === name).length)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    root.add(mesh)
    batches.set(name, mesh)
  }
  const items = layout.map((entry, i) => {
    const [kind, x, z, sort] = entry, ball = sort && balls[sort], name = model(entry), index = used.get(name) ?? 0
    const height = ball ? ball.radius : half[kind as 'cone'], wide = ball ? ball.radius : width[kind as 'cone']
    const home = new Vector3(x, terrain.height({ x, z }) + height, z)
    const facing = new Quaternion().setFromAxisAngle(up, i * 1.7)
    // A ball rarely lies with its pattern straight up. A long one still lies flat.
    if (ball) facing.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), .5 + i))
    used.set(name, index + 1)
    return {
      kind, sort, ball, name, wide, index, home, facing, p: home.clone(), q: facing.clone(),
      v: new Vector3(), w: new Vector3(), moving: false, moved: false, ready: 0,
    }
  })
  type Item = typeof items[number]
  const matrix = new Matrix4(), one = new Vector3(1, 1, 1), turn = new Quaternion(), axis = new Vector3()
  function draw(item: Item) {
    const mesh = batches.get(item.name)!
    mesh.setMatrixAt(item.index, matrix.compose(item.p, item.q, one))
    mesh.instanceMatrix.needsUpdate = true
  }
  items.forEach(draw)

  // The nearest stable pose, and how high the centre sits in it.
  function rest(item: Item) {
    if (item.ball) {
      if (!item.ball.long) return { height: item.ball.radius, target: item.q }
      // It ends up lying on its belly.
      axis.set(1, 0, 0).applyQuaternion(item.q)
      const height = stand(item.ball, axis.y), goal = axis.clone().setY(0)
      return { height, target: turn.setFromUnitVectors(axis, goal.lengthSq() < 1e-6 ? goal.set(1, 0, 0) : goal.normalize()).multiply(item.q).clone() }
    }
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
      if (pace > .3 && low && item.ready <= 0 && Math.abs(along) < .9 + item.wide && Math.abs(across) < .16 + item.wide) {
        const side = Math.sign(across) || 1, way = Math.sign(rider.speed)
        const drive = item.ball?.drive ?? 1.05, out = side * (.5 + .22 * pace)
        item.v.set(east * way * pace * drive - north * out, .5 + pace * (item.ball ? .32 : .4) * (.8 + .4 * random()),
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
      const { position, blocked } = terrain.resolve(item.p, next, item.wide)
      if (blocked) {
        item.v.x *= -.35
        item.v.z *= -.35
      }
      item.p.set(position.x, item.p.y + item.v.y * dt, position.z)
      const { ball } = item
      if (ball) { const kept = Math.exp(-ball.drag * dt); item.v.x *= kept; item.v.z *= kept }
      const { height, target } = rest(item)
      const floor = terrain.height(item.p) + height
      if (item.p.y <= floor) {
        item.p.y = floor
        let back = ball ? ball.bounce : .32
        if (ball?.long && item.v.y < -.9) {
          // It touches the ground away from its middle, under its lower end, so no two bounces are alike:
          // it jumps to that side, vaults over an end that lands ahead and skids on one that trails.
          axis.set(1, 0, 0).applyQuaternion(item.q)
          const tip = -(ball.long ** 2 - ball.radius ** 2) * axis.y / height ** 2, vault = (item.v.x * axis.x + item.v.z * axis.z) * tip
          const kick = -item.v.y * tip * 1.6 - Math.max(0, vault) * tip * .5
          item.v.x = .88 * item.v.x + axis.x * kick
          item.v.z = .88 * item.v.z + axis.z * kick
          back = Math.max(.25, Math.min(1.1, ball.bounce - .16 + .4 * Math.abs(axis.y) + .5 * vault / -item.v.y))
        }
        item.v.y = item.v.y < -.9 ? -back * item.v.y : 0
        if (ball) {
          // Roll with the slope.
          const gx = terrain.height({ x: item.p.x + .3, z: item.p.z }) - terrain.height({ x: item.p.x - .3, z: item.p.z })
          const gz = terrain.height({ x: item.p.x, z: item.p.z + .3 }) - terrain.height({ x: item.p.x, z: item.p.z - .3 })
          item.v.x -= gx / .6 * 5 * dt
          item.v.z -= gz / .6 * 5 * dt
          item.w.set(item.v.z, 0, -item.v.x).divideScalar(height)
        }
        const flat = Math.hypot(item.v.x, item.v.z)
        const slower = Math.max(0, flat - (ball ? ball.roll : 6.5) * dt) / (flat || 1)
        item.v.x *= slower
        item.v.z *= slower
        if (!ball) {
          item.w.multiplyScalar(Math.exp(-7 * dt))
          item.q.slerp(target, 1 - Math.exp(-(flat < 1.5 ? 12 : 3) * dt))
        } else if (ball.long && flat < 2.5) item.q.slerp(target, 1 - Math.exp(-7 * (1 - flat / 2.5) * dt))
        if (flat * slower < .02 && !item.v.y && (ball && !ball.long || item.q.angleTo(target) < .01)) item.moving = false
      }
      const spin = item.w.length()
      if (spin > .01) item.q.premultiply(turn.setFromAxisAngle(axis.copy(item.w).divideScalar(spin), spin * dt)).normalize()
      draw(item)
    }
    return hit
  }
  return { root, update, items }
}
