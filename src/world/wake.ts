import {
  Color, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, PlaneGeometry, Quaternion, Vector3,
  type Object3D,
} from 'three'
import type { Point, Surface, Terrain } from '../core/contracts'
import { floorAt } from './country'
import { trees } from './layout'
import { woods } from './outland'
import { zonesNear } from './zones'

const standing = [...trees, ...woods.map(({ x, z, h }) => [x, z, h] as const)]
export type Ride = {
  x: number, z: number, yaw: number, speed: number, surface: Surface
  skid: number // 0..1, rear wheel locked
  bump: number // 0..1, knock this frame
  wet?: number // 0..1, water on the road
  afloat?: boolean // wheels under water: neither dust nor marks
  soaked?: number // 0..1, tyres still dripping after a ford
}
const axle = .59, puffs = 150, prints = 260
const dust = { street: new Color('#c9c4bb'), trail: new Color('#dcbd8d'), offroad: new Color('#86a04a') }
const spray = new Color('#d3e2ec')
const track = { street: new Color('#2b303a'), trail: new Color('#9a7549'), offroad: new Color('#74863f') }
const damp = new Color('#5f452b'), beach = { dust: new Color('#dcc592'), track: new Color('#a98d5c') }
// Sand, packed earth and paving are not lawn.
const sandy = (p: Point) => p.z < -25 || !!floorAt(p.x, p.z)
const hidden = new Matrix4().makeScale(0, 0, 0)
const up = new Vector3(0, 1, 0)

// Everything the bicycle stirs up: fallen leaves, dust, blades of grass and tyre marks.
export function createWake(world: Object3D, terrain: Pick<Terrain, 'height'>, random = Math.random) {
  const root = new Group()
  const matrix = new Matrix4(), position = new Vector3(), turn = new Quaternion(), scale = new Vector3()

  // Fallen leaves rest where the scenery put them until something rides through.
  const litter = world.getObjectByName('litter') as InstancedMesh | undefined
  const leaves = Array.from({ length: litter?.count ?? 0 }, (_, index) => {
    const home = new Matrix4()
    litter!.getMatrixAt(index, home)
    const p = new Vector3(), q = new Quaternion(), s = new Vector3()
    home.decompose(p, q, s)
    return { index, home, start: p.clone(), p, q, s, v: new Vector3(), spin: new Vector3(), air: false, moved: false }
  })
  if (litter) litter.frustumCulled = false

  function flutter(dt: number, ride: Ride) {
    const pace = Math.abs(ride.speed)
    const east = Math.sin(ride.yaw), north = -Math.cos(ride.yaw)
    let kicked = 0, dirty = false
    for (const leaf of leaves) {
      const dx = leaf.p.x - ride.x, dz = leaf.p.z - ride.z
      if (!leaf.air) {
        const far = dx * dx + dz * dz
        if (leaf.moved && far > 1600) {
          // Back in the gutter for the next visit, well out of sight.
          leaf.p.copy(leaf.start)
          leaf.moved = false
          litter!.setMatrixAt(leaf.index, leaf.home)
          dirty = true
        }
        if (pace < 1 || far > 2) continue
        const along = dx * east + dz * north, across = -dx * north + dz * east
        if (Math.abs(along) > axle + .2 || Math.abs(across) > .2 + pace * .06) continue
        const side = Math.sign(across) || 1, force = Math.min(1.2, pace / 6)
        const out = side * (.3 + random()) * force, on = pace * (.15 + .3 * random())
        leaf.v.set(-north * out + east * on, (.9 + 1.9 * random()) * force, east * out + north * on)
        leaf.spin.set(random() * 9 - 4.5, random() * 9 - 4.5, random() * 9 - 4.5)
        leaf.air = leaf.moved = true
        kicked++
      }
      // Light and flat: they brake in the air and drift down.
      const drag = Math.exp(-1.7 * dt)
      leaf.v.multiplyScalar(drag)
      leaf.v.y -= 2.9 * dt
      leaf.v.x += Math.sin(leaf.p.y * 7 + leaf.index) * 1.6 * dt
      leaf.p.addScaledVector(leaf.v, dt)
      turn.setFromAxisAngle(scale.copy(leaf.spin).normalize(), leaf.spin.length() * dt)
      leaf.q.premultiply(turn)
      const ground = terrain.height(leaf.p) + .016
      if (leaf.p.y <= ground && leaf.v.y < 0) {
        leaf.p.y = ground
        leaf.air = false
        leaf.q.setFromAxisAngle(up, leaf.index)
      }
      litter!.setMatrixAt(leaf.index, matrix.compose(leaf.p, leaf.q, leaf.s))
      dirty = true
    }
    if (dirty) litter!.instanceMatrix.needsUpdate = true
    return kicked
  }

  const cloud = new InstancedMesh(new IcosahedronGeometry(1),
    new MeshLambertMaterial({ flatShading: true, transparent: true, opacity: .5, depthWrite: false }), puffs)
  const bits = Array.from({ length: puffs }, () =>
    ({ p: new Vector3(), v: new Vector3(), age: 1, life: 1, size: 0, heavy: false }))
  const marks = new InstancedMesh(new PlaneGeometry().rotateX(-Math.PI / 2),
    new MeshLambertMaterial({ transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), prints)
  marks.receiveShadow = true
  for (const mesh of [cloud, marks]) {
    mesh.frustumCulled = false
    for (let i = 0; i < mesh.count; i++) {
      mesh.setMatrixAt(i, hidden)
      mesh.setColorAt(i, dust.street)
    }
    root.add(mesh)
  }

  let nextBit = 0, owed = 0
  function puff(from: Point, ride: Ride, strength: number) {
    const heavy = ride.surface === 'offroad' && !ride.skid
    const index = nextBit++ % puffs
    const bit = bits[index]!
    const jitter = () => random() - .5
    bit.p.set(from.x + jitter() * .1, terrain.height(from) + .05, from.z + jitter() * .1)
    const drift = ride.speed * (heavy ? .1 : .22)
    bit.v.set(Math.sin(ride.yaw) * drift + jitter() * .9, (heavy ? 1.4 : .45) * (.6 + random()),
      -Math.cos(ride.yaw) * drift + jitter() * .9)
    Object.assign(bit, { age: 0, heavy, life: heavy ? .5 : .6 + .5 * random(), size: heavy ? .022 : (.07 + .1 * random()) * strength })
    const water = (ride.wet ?? 0) > .3 && ride.surface !== 'offroad'
    if (water) {
      // Fine drops thrown up by the tyre.
      bit.v.y += .5 + random()
      Object.assign(bit, { life: .4, size: .022 + .03 * random() })
    }
    cloud.setColorAt(index, water ? spray : heavy && sandy(from) ? beach.dust : dust[ride.surface])
    cloud.instanceColor!.needsUpdate = true
  }

  let nextMark = 0
  let last: Point | undefined
  function print(rear: Point, ride: Ride) {
    const marking = !ride.afloat && (ride.skid > 0 || (ride.soaked ?? 0) > .05 || (ride.surface !== 'street' && Math.abs(ride.speed) > .1))
    if (!marking) { last = undefined; return }
    last ??= rear
    const dx = rear.x - last.x, dz = rear.z - last.z, length = Math.hypot(dx, dz)
    if (length > 2) last = rear
    if (length < .2 || length > 2) return
    const middle = { x: (rear.x + last.x) / 2, z: (rear.z + last.z) / 2 }
    const forward = new Vector3(dx, terrain.height(rear) - terrain.height(last), dz).normalize()
    const right = new Vector3(-dz, 0, dx).divideScalar(length)
    const slope = terrain.height({ x: middle.x + right.x * .1, z: middle.z + right.z * .1 }) - terrain.height(middle)
    right.setY(slope / .1).normalize()
    const normal = right.clone().cross(forward).normalize()
    matrix.makeBasis(right, normal, forward.clone().negate())
      .scale(scale.set(ride.skid ? .075 : .05, 1, length + .03))
      .setPosition(middle.x, (terrain.height(rear) + terrain.height(last)) / 2 + .012, middle.z)
    const index = nextMark++ % prints
    marks.setMatrixAt(index, matrix)
    marks.setColorAt(index, ride.soaked && ride.surface === 'trail' ? damp : ride.surface === 'offroad' && sandy(rear) ? beach.track : track[ride.surface])
    marks.instanceMatrix.needsUpdate = marks.instanceColor!.needsUpdate = true
    last = rear
  }

  // A knock on a leafy tree brings some of its fallen leaves down again from the crown.
  // Returns the trunk that was hit, if any.
  function knock(at: Point) {
    const hit = ([x, z, h]: readonly [number, number, number]) => Math.hypot(at.x - x, at.z - z) < .9 + .04 * h
    const tree = standing.find(hit) ?? zonesNear(at, 2).flatMap(o => o.trees).map(({ x, z, h }) => [x, z, h] as const).find(hit)
    if (!tree) return
    const [x, z, h] = tree
    const near = h < 8 ? leaves.filter(leaf => !leaf.air && Math.hypot(leaf.start.x - x, leaf.start.z - z) < 13).slice(0, 26) : []
    for (const leaf of near) {
      const a = random() * Math.PI * 2, r = h * .24 * Math.sqrt(random())
      leaf.p.set(x + r * Math.sin(a), 0, z + r * Math.cos(a))
      leaf.p.y = terrain.height(leaf.p) + h * (.45 + .3 * random())
      leaf.v.set(random() - .5, -.3 * random(), random() - .5)
      leaf.spin.set(random() * 7 - 3.5, random() * 7 - 3.5, random() * 7 - 3.5)
      leaf.air = leaf.moved = true
    }
    return { x, z }
  }

  // Returns how many leaves took off, for the rustle.
  function update(dt: number, ride: Ride) {
    const pace = Math.abs(ride.speed)
    const rear = { x: ride.x - Math.sin(ride.yaw) * axle, z: ride.z + Math.cos(ride.yaw) * axle }
    print(rear, ride)
    const splash = ride.surface === 'offroad' || pace < 2 ? 0 : (ride.wet ?? 0) * pace * 4
    const rate = splash + (ride.skid ? 70 * ride.skid : ride.surface === 'trail' ? pace * 4 : ride.surface === 'offroad' ? pace * 3 : 0)
    owed = Math.min(12, owed + (pace > 1 ? rate * dt : 0) + ride.bump * 5) * (ride.afloat ? 0 : 1)
    for (; owed >= 1; owed--) puff(rear, ride, 1 + ride.skid * .6)
    let alive = false
    bits.forEach((bit, i) => {
      if (bit.age >= 1) return
      alive = true
      bit.age = Math.min(1, bit.age + dt / bit.life)
      if (bit.heavy) bit.v.y -= 7 * dt
      else bit.v.multiplyScalar(Math.exp(-2.4 * dt))
      bit.p.addScaledVector(bit.v, dt)
      // Dust swells and thins out; flecks of grass just fall.
      const size = bit.heavy ? bit.size * Math.min(1, 4 - 4 * bit.age) : bit.size * (.5 + 1.6 * bit.age) * Math.min(1, 2.4 - 2.4 * bit.age)
      cloud.setMatrixAt(i, matrix.compose(position.copy(bit.p), turn.identity(), scale.setScalar(bit.age < 1 ? size : 0)))
    })
    if (alive) cloud.instanceMatrix.needsUpdate = true
    return flutter(dt, ride)
  }
  return { root, update, knock }
}
