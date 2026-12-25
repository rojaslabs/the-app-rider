import { Group, Matrix4, Quaternion, Vector3, type InstancedMesh, type Object3D } from 'three'
import type { Point, Surface, Terrain } from '../core/contracts'
import { createDust } from './dust'
import { trees } from './layout'
import { woods } from './outland'
import { createTracks, groundAt, markOf, type Ground } from './tracks'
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
const axle = .59
const up = new Vector3(0, 1, 0)

// Everything the bicycle stirs up: fallen leaves, dust, blades of grass and tyre marks.
export function createWake(world: Object3D, terrain: Pick<Terrain, 'height'>, random = Math.random) {
  const root = new Group()
  const matrix = new Matrix4(), turn = new Quaternion(), scale = new Vector3()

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

  const tracks = createTracks(terrain), dust = createDust(terrain, random)
  root.add(dust.root, tracks.mesh)

  let before: Point | undefined
  // The rear wheel draws a line; sliding sideways, it sweeps a band.
  function print(rear: Point, ride: Ride, ground: Ground) {
    const dx = rear.x - (before?.x ?? rear.x), dz = rear.z - (before?.z ?? rear.z), l = Math.hypot(dx, dz)
    const slip = l > .004 ? Math.abs(dx * Math.cos(ride.yaw) + dz * Math.sin(ride.yaw)) / l : 0
    if (l > .02) before = rear
    before ??= rear
    if (ride.afloat || (Math.abs(ride.speed) < .1 && !ride.skid)) { tracks.lay(); return }
    const { skid } = ride, mark = markOf(ground, skid, ride.wet, ride.soaked)
    tracks.lay({ x: rear.x, z: rear.z, ...mark, half: .026 + .012 * skid + .13 * slip * Math.min(1, skid * 2) })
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
    const east = Math.sin(ride.yaw) * axle, north = -Math.cos(ride.yaw) * axle
    const rear = { x: ride.x - east, z: ride.z - north }, ground = groundAt(rear, ride.surface)
    print(rear, ride, ground)
    dust.update(dt, { x: ride.x + east, z: ride.z + north }, rear, ground, { ...ride, wet: ride.wet ?? 0 }, ride.afloat)
    return flutter(dt, ride)
  }
  return { root, update, knock, tracks, dust }
}
