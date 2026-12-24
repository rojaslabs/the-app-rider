import { Color, Euler, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three'
import type { Point, Terrain } from '../core/contracts'
import { generator } from './growth'
import { roadAt } from './roads'

// Loose pebbles on the gravel trails and along the edge of the roads. They only exist around the rider.
// Wheels and boots push them aside, and they stay where they stop.
export type Passer = Point & { yaw: number, speed: number, skid: number, onFoot: boolean }
type Pebble = {
  index: number, r: number, tone: number, ready: number, moving: boolean
  p: Vector3, v: Vector3, q: Quaternion, spin: Vector3
}
type Square = { x: number, z: number, pebbles: Pebble[] }

const cell = 2, reach = 17, each = 52, axle = .59, tones = ['#b9a88a', '#8d8478', '#a3957d', '#cdbfa3', '#6f6a63'].map(c => new Color(c))
const hidden = new Matrix4().makeScale(0, 0, 0)

export function createGravel(terrain: Pick<Terrain, 'height' | 'surface'>, count = 2600, random = Math.random) {
  const shape = new IcosahedronGeometry(1), at = shape.attributes.position!
  // Worn by the weather: no two sides alike.
  for (let i = 0; i < at.count; i++) {
    const key = Math.round(at.getX(i) * 9) * 81 + Math.round(at.getY(i) * 9) * 9 + Math.round(at.getZ(i) * 9), push = 1 + .22 * Math.sin(key * 12.9898)
    at.setXYZ(i, at.getX(i) * push * 1.2, at.getY(i) * push * .72, at.getZ(i) * push)
  }
  const mesh = new InstancedMesh(shape, new MeshLambertMaterial({ flatShading: true }), count)
  mesh.name = 'gravel'
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, hidden)
    mesh.setColorAt(i, tones[0]!)
  }
  const free = Array.from({ length: count }, (_, i) => count - 1 - i)
  const awake = new Map<number, Square>(), asleep = new Map<number, Square>(), moving = new Set<Pebble>()
  const matrix = new Matrix4(), scale = new Vector3(), turn = new Quaternion(), axis = new Vector3()
  const key = (i: number, j: number) => (i + 5000) * 10000 + j + 5000

  function draw(o: Pebble) {
    if (o.index < 0) return
    mesh.setMatrixAt(o.index, matrix.compose(o.p, o.q, scale.setScalar(o.r)))
    mesh.instanceMatrix.needsUpdate = true
  }
  function scatter(i: number, j: number): Square {
    const luck = generator(key(i, j)), pebbles: Pebble[] = []
    for (let k = 0; k < each; k++) {
      const p = { x: (i + luck()) * cell, z: (j + luck()) * cell }, size = luck(), chance = luck(), tone = Math.floor(luck() * tones.length), a = luck() * 6.3, b = luck()
      const road = roadAt(p, 1.1), out = road ? road.distance - road.route.width / 2 : Infinity, trail = terrain.surface(p) === 'trail'
      // Plenty on gravel, fewer in the two worn ruts; strays where asphalt meets the grass.
      const rut = !!road && Math.abs(road.distance - .62) < .24
      const share = trail ? rut ? .45 : .8 : road?.route.surface === 'street' && road.route.name !== 'pier' && out > -.75 ? .34 : 0
      if (chance > share) continue
      const r = .015 + .034 * size ** 1.8 + (size > .96 ? .022 : 0)
      pebbles.push({
        index: -1, r, tone, ready: 0, moving: false, p: new Vector3(p.x, terrain.height(p) + r * .3, p.z), v: new Vector3(),
        q: new Quaternion().setFromEuler(new Euler(b - .5, a, (b * 7 % 1) - .5)), spin: new Vector3(),
      })
    }
    return { x: (i + .5) * cell, z: (j + .5) * cell, pebbles }
  }
  function wake(i: number, j: number) {
    const id = key(i, j)
    if (awake.has(id)) return
    const square = asleep.get(id) ?? scatter(i, j)
    asleep.delete(id)
    awake.set(id, square)
    for (const o of square.pebbles) {
      const index = free.pop()
      if (index === undefined) continue
      o.index = index
      mesh.setColorAt(index, tones[o.tone]!)
      draw(o)
    }
    if (square.pebbles.length) mesh.instanceColor!.needsUpdate = true
  }
  function rest(id: number, square: Square) {
    awake.delete(id)
    for (const o of square.pebbles) {
      if (o.index >= 0) {
        mesh.setMatrixAt(o.index, hidden)
        mesh.instanceMatrix.needsUpdate = true
        free.push(o.index)
      }
      o.index = -1
      if (o.moving) {
        o.p.y = terrain.height(o.p) + o.r * .3
        o.v.set(0, 0, 0)
        o.moving = false
        moving.delete(o)
      }
    }
    // The last squares are remembered as they were left.
    asleep.set(id, square)
    if (asleep.size > 700) asleep.delete(asleep.keys().next().value!)
  }

  let middle: Point | undefined, last: { front: Point, rear: Point } | undefined
  // Pushes whatever lies under a wheel, or a boot, on its way from `a` to `b`. Returns how many moved.
  function press(a: Point, b: Point, wide: number, rider: Passer) {
    const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, pace = Math.abs(rider.speed), way = Math.sign(rider.speed) || 1
    const east = Math.sin(rider.yaw) * way, south = -Math.cos(rider.yaw) * way
    let hit = 0
    for (let i = Math.floor((b.x - .2) / cell); i <= Math.floor((b.x + .2) / cell); i++) for (let j = Math.floor((b.z - .2) / cell); j <= Math.floor((b.z + .2) / cell); j++)
      for (const o of awake.get(key(i, j))?.pebbles ?? []) {
        if (o.ready > 0 || o.p.y - terrain.height(o.p) > .1) continue
        const t = l2 ? Math.max(0, Math.min(1, ((o.p.x - a.x) * dx + (o.p.z - a.z) * dz) / l2)) : 1
        const ex = o.p.x - a.x - dx * t, ez = o.p.z - a.z - dz * t, off = Math.hypot(ex, ez), limit = wide + o.r
        if (off > limit) continue
        // Squeezed out from under the tyre: small ones shoot away, big ones roll aside.
        const side = Math.sign(-ex * south + ez * east) || (random() < .5 ? -1 : 1), light = Math.min(1.5, .03 / o.r)
        const force = Math.min(1.3, .2 + pace / 7) * (1.15 - .5 * off / limit)
        const aside = side * force * (.7 + 1.5 * random()) * (.6 + .5 * light), on = pace * ((.08 + .3 * random()) * light + .5 * rider.skid)
        o.v.set(-south * aside + east * on, force * light * (.35 + 1.5 * random()) * (1 + rider.skid), east * aside + south * on)
        o.spin.set(o.v.z, 0, -o.v.x).multiplyScalar(5 + 9 * random())
        o.ready = .22
        o.moving = true
        moving.add(o)
        hit++
      }
    return hit
  }

  // Returns how many pebbles were set in motion.
  function update(dt: number, rider: Passer) {
    if (!middle || Math.hypot(rider.x - middle.x, rider.z - middle.z) > .8) {
      middle = { x: rider.x, z: rider.z }
      for (const [id, square] of awake) if (Math.hypot(square.x - rider.x, square.z - rider.z) > reach + 3) rest(id, square)
      const ci = Math.floor(rider.x / cell), cj = Math.floor(rider.z / cell), n = Math.ceil(reach / cell)
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++)
        if (Math.hypot((ci + i + .5) * cell - rider.x, (cj + j + .5) * cell - rider.z) < reach) wake(ci + i, cj + j)
    }
    const spot = (d: number) => ({ x: rider.x + Math.sin(rider.yaw) * d, z: rider.z - Math.cos(rider.yaw) * d })
    const now = rider.onFoot ? { front: spot(.12), rear: spot(-.05) } : { front: spot(axle), rear: spot(-axle) }
    let hit = 0
    if (last && dt > 0 && Math.abs(rider.speed) > .25) for (const wheel of ['front', 'rear'] as const) {
      // A jump in position is a new start, not a ride.
      if (Math.hypot(now[wheel].x - last[wheel].x, now[wheel].z - last[wheel].z) < 1.5) hit += press(last[wheel], now[wheel], rider.onFoot ? .1 : .06, rider)
    }
    last = now
    for (const o of moving) {
      o.ready -= dt
      o.v.y -= 9.81 * dt
      o.p.addScaledVector(o.v, dt)
      const floor = terrain.height(o.p) + o.r * .3
      if (o.p.y <= floor) {
        o.p.y = floor
        o.v.y = o.v.y < -.5 ? o.v.y * -(.25 + .2 * random()) : 0
        const flat = Math.hypot(o.v.x, o.v.z), slower = Math.max(0, flat - 5.5 * dt) / (flat || 1)
        o.v.x *= slower
        o.v.z *= slower
        o.spin.set(o.v.z, 0, -o.v.x).divideScalar(o.r * 1.6)
        if (flat * slower < .03 && !o.v.y) {
          o.v.set(0, 0, 0)
          o.moving = false
          o.ready = 0
          moving.delete(o)
        }
      }
      const spin = o.spin.length()
      if (o.moving && spin > .01) o.q.premultiply(turn.setFromAxisAngle(axis.copy(o.spin).divideScalar(spin), Math.min(.9, spin * dt))).normalize()
      draw(o)
    }
    return hit
  }
  return { mesh, update, pebbles: () => [...awake.values()].flatMap(o => o.pebbles) }
}
