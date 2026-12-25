import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Matrix4,
  MeshLambertMaterial, OctahedronGeometry, Quaternion, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point, Terrain } from '../core/contracts'
import { floorAt, lagoonAt } from './country'
import { beachSand, inland } from '../data/island'
import { generator, patches } from './growth'
import { offAsphalt } from './junctions'
import { trees as islandTrees } from './islandPlan'
import { trees } from './layout'
import { woods } from './outland'
import { nearWater } from './pools'
import { roadAt, townRoad } from './roads'
import { createSlots } from './slots'
import { zonesNear } from './zones'

// Light things lying about all over the country: fallen leaves, pine cones, mushrooms, dandelions,
// flowers and shells. They exist around the rider only, react to whatever passes and stay as it left them.
type Kind = 'leaf' | 'cone' | 'cap' | 'puff' | 'bloom' | 'shell' | 'seed'
export type Mover = Point & { yaw: number, speed: number, wide: number }
type Item = {
  kind: Kind, index: number, tone: Color, size: number, home: Vector3
  p: Vector3, q: Quaternion, v: Vector3, spin: Vector3, air: boolean, ready: number, gone: boolean, age: number
}
type Square = { x: number, z: number, items: Item[] }
const cell = 4, reach = 23, axle = .59, up = new Vector3(0, 1, 0), hidden = new Matrix4().makeScale(0, 0, 0)
const room: Record<Kind, number> = { leaf: 5600, cone: 220, cap: 200, puff: 260, bloom: 320, shell: 200, seed: 260 }
const autumn = ['#d9762a', '#e39a34', '#c25331', '#efb84a', '#a8432e', '#b98a3a'].map(c => new Color(c)), dry = ['#8a6238', '#a57a45', '#70502f'].map(c => new Color(c))
const petals = ['#efb8e8', '#faf1c4', '#ecbc47', '#ab77cc', '#e9604a', '#fdf6ea'].map(c => new Color(c)), white = new Color('#ffffff')
const shells = ['#f6e3d0', '#e8b9a8', '#d9d2c4', '#f3efe6'].map(c => new Color(c)), hats = ['#c8382c', '#b9793e', '#e8d3a8'].map(c => new Color(c))

function paint(geometry: BufferGeometry, color: string) {
  const plain = geometry.index ? geometry.toNonIndexed() : geometry, { r, g, b } = new Color(color)
  plain.deleteAttribute('uv')
  plain.setAttribute('color', new Float32BufferAttribute(Array.from({ length: plain.getAttribute('position').count }, () => [r, g, b]).flat(), 3))
  return plain
}
// Whatever is white here takes the colour of each piece.
const shapes: Record<Kind, () => BufferGeometry> = {
  leaf: () => paint(new OctahedronGeometry(1).scale(1, .07, .62), '#ffffff'),
  cone: () => mergeGeometries([0, 1, 2, 3].map(i => paint(new ConeGeometry(.62 - Math.abs(i - 1) * .16, .62, 6).rotateY(i).translate(0, .26 + i * .32, 0), i % 2 ? '#7a5535' : '#8f6640'))).translate(0, -.75, 0),
  cap: () => mergeGeometries([paint(new CylinderGeometry(.17, .24, .8, 6).translate(0, .4, 0), '#f4ead2'), paint(new ConeGeometry(.62, .5, 8).translate(0, .98, 0), '#ffffff')]),
  puff: () => mergeGeometries([paint(new CylinderGeometry(.03, .04, 1, 4).translate(0, .5, 0), '#7f9a48'), paint(new IcosahedronGeometry(.18, 1).translate(0, 1.12, 0), '#ffffff')]),
  bloom: () => mergeGeometries([paint(new CylinderGeometry(.03, .04, 1, 4).translate(0, .5, 0), '#6f9242'),
    ...[0, 1, 2, 3, 4].map(i => paint(new BoxGeometry(.2, .05, .3).translate(0, 0, .22).rotateX(-.3).rotateY(i * 1.257).translate(0, 1.02, 0), '#ffffff')), paint(new OctahedronGeometry(.13).translate(0, 1.06, 0), '#e8b23a')]),
  shell: () => paint(new ConeGeometry(.8, .5, 7).scale(1, 1, .8).translate(0, .15, 0), '#ffffff'),
  seed: () => paint(new OctahedronGeometry(1).scale(.5, 1.4, .5), '#ffffff'),
}
const inPlace: ReadonlySet<Kind> = new Set(['puff', 'bloom'])

export function createLitter(terrain: Pick<Terrain, 'height'>, share = 1, random = Math.random) {
  const root = new Group(), material = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  root.name = 'litter-everywhere'
  const meshes = {} as Record<Kind, InstancedMesh>, slots = {} as Record<Kind, ReturnType<typeof createSlots>>
  for (const kind of Object.keys(shapes) as Kind[]) {
    const n = Math.ceil(room[kind] * share), mesh = meshes[kind] = new InstancedMesh(shapes[kind](), material, n)
    mesh.name = 'fallen'
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, hidden); mesh.setColorAt(i, white) }
    slots[kind] = createSlots(mesh)
    root.add(mesh)
  }
  const matrix = new Matrix4(), scale = new Vector3(), turn = new Quaternion(), axis = new Vector3(), normal = new Vector3()
  const awake = new Map<number, Square>(), asleep = new Map<number, Square>(), moving = new Set<Item>(), seeds: Item[] = []
  const key = (i: number, j: number) => (i + 5000) * 10000 + j + 5000
  // Trees of the villa and Isla Brisa by squares, to know where leaves fall.
  const planted = [
    ...woods,
    ...trees.map(([x, z, h]) => ({ x, z, h, kind: h < 8 ? 'aspen' as const : 'pine' as const })),
    ...islandTrees.map(({ x, z, height: h }) => ({ x, z, h, kind: 'aspen' as const })),
  ]
  const standing = (p: Point) => [...planted.filter(o => Math.abs(o.x - p.x) < 9 && Math.abs(o.z - p.z) < 9), ...zonesNear(p, 6).flatMap(o => o.trees.filter(t => Math.abs(t.x - p.x) < 9 && Math.abs(t.z - p.z) < 9))]

  // Only the pieces that changed travel to the graphics card.
  function touch(kind: Kind, index: number) {
    const { instanceMatrix } = meshes[kind]
    instanceMatrix.addUpdateRange(index * 16, 16)
    instanceMatrix.needsUpdate = true
  }
  function draw(o: Item) {
    if (o.index < 0) return
    meshes[o.kind].setMatrixAt(o.index, o.gone ? hidden : matrix.compose(o.p, o.q, scale.setScalar(o.size)))
    touch(o.kind, o.index)
  }
  function claim(o: Item) {
    const index = slots[o.kind].take()
    if (index === undefined) return
    o.index = index
    meshes[o.kind].setColorAt(index, o.tone)
    meshes[o.kind].instanceColor!.addUpdateRange(index * 3, 3)
    meshes[o.kind].instanceColor!.needsUpdate = true
    draw(o)
  }
  function release(o: Item) {
    if (o.index < 0) return
    meshes[o.kind].setMatrixAt(o.index, hidden)
    touch(o.kind, o.index)
    slots[o.kind].give(o.index)
    o.index = -1
  }
  // Lying flat on the slope, turned any way.
  function flat(p: Vector3, angle: number, q: Quaternion) {
    const e = .25, y = terrain.height(p)
    normal.set((y - terrain.height({ x: p.x + e, z: p.z })) / e, 1, (y - terrain.height({ x: p.x, z: p.z + e })) / e).normalize()
    return q.setFromUnitVectors(up, normal).multiply(turn.setFromAxisAngle(up, angle))
  }
  function scatter(i: number, j: number): Square {
    const luck = generator(key(i, j) * 3 + 1), x0 = i * cell, z0 = j * cell, middle = { x: x0 + cell / 2, z: z0 + cell / 2 }, items: Item[] = []
    const add = (kind: Kind, x: number, z: number, size: number, tone: Color, lift = 0) => {
      const p = new Vector3(x, 0, z)
      p.y = terrain.height(p) + lift
      const q = inPlace.has(kind) || kind === 'cap' ? new Quaternion().setFromAxisAngle(up, luck() * 6.3) : flat(p, luck() * 6.3, new Quaternion())
      if (kind === 'cone') q.multiply(turn.setFromAxisAngle(axis.set(1, 0, 0), 1.45))
      items.push({ kind, index: -1, tone, size, home: p.clone(), p, q, v: new Vector3(), spin: new Vector3(), air: false, ready: 0, gone: false, age: 0 })
    }
    const spot = () => ({ x: x0 + luck() * cell, z: z0 + luck() * cell })
    const onIsland = middle.z < -100 && inland(middle.x, middle.z) > -2
    const dryLand = (p: Point) => (p.z < -100 ? inland(p.x, p.z) > .5 : p.z > -30 && lagoonAt(p.x, p.z) > 1 && !nearWater(p, .3))
    const verge = (p: Point) => { const road = roadAt(p, 3); return townRoad(p) < 7 ? -1 : Math.min(offAsphalt(p), road ? road.distance - road.route.width / 2 : 3) }
    if ((!onIsland && middle.z < -34) || lagoonAt(middle.x, middle.z) < .9) return { ...middle, items }
    const around = standing(middle), leafy = around.filter(o => o.kind === 'aspen'), pines = around.filter(o => o.kind === 'pine'), tar = !!floorAt(middle.x, middle.z)
    const inVilla = townRoad(middle) < 7 || (Math.abs(middle.x - 22) < 24 && Math.abs(middle.z - 8) < 34)
    if (onIsland) {
      // Fallen leaves under Isla Brisa trees, stray petals/papers on the streets and shells on Playa Brisa.
      for (const o of leafy) for (let n = Math.round(2.4 * o.h); n > 0; n--) {
        const a = luck() * 6.3, away = o.h * (.12 + .65 * luck() ** .8), p = { x: o.x + away * Math.sin(a), z: o.z + away * Math.cos(a) }
        if (p.x < x0 || p.x >= x0 + cell || p.z < z0 || p.z >= z0 + cell || !dryLand(p)) continue
        add('leaf', p.x, p.z, .06 + .045 * luck(), autumn[Math.floor(luck() * autumn.length)]!, .015)
      }
      for (let n = Math.floor(luck() * 5); n > 0; n--) {
        const p = spot()
        if (!dryLand(p)) continue
        const sandy = terrain.height(p) < 1.85 || beachSand(p.x, p.z) > .5
        if (sandy) add('shell', p.x, p.z, .045 + .05 * luck(), shells[Math.floor(luck() * 4)]!, .012)
        else add('leaf', p.x, p.z, .055 + .04 * luck(), (luck() < .4 ? petals : autumn)[Math.floor(luck() * 6)]!, .015)
      }
      return { ...middle, items }
    }
    // Under every broad crown, thinning out with distance, and a few that the wind took further.
    for (const o of leafy) for (let n = Math.round(3 * o.h); n > 0; n--) {
      const a = luck() * 6.3, away = o.h * (.12 + .62 * luck() ** .8), p = { x: o.x + away * Math.sin(a), z: o.z + away * Math.cos(a) }
      if (p.x < x0 || p.x >= x0 + cell || p.z < z0 || p.z >= z0 + cell || !dryLand(p)) continue
      add('leaf', p.x, p.z, .06 + .05 * luck(), autumn[Math.floor(luck() * autumn.length)]!, .012)
    }
    for (let n = Math.floor(luck() * (around.length ? 9 : 5)); n > 0 && !tar; n--) { const p = spot(); if (dryLand(p)) add('leaf', p.x, p.z, .05 + .04 * luck(), (luck() < .6 ? dry : autumn)[Math.floor(luck() * 3)]!, .012) }
    // Heaps gathered against the verge: made to be ridden through.
    if (!inVilla && luck() < (leafy.length ? .24 : .05)) {
      const p = spot(), off = verge(p)
      if (off > .3 && dryLand(p)) for (let n = 64; n > 0; n--) {
        const a = luck() * 6.3, away = .95 * Math.sqrt(luck())
        add('leaf', p.x + away * Math.sin(a), p.z + away * Math.cos(a), .05 + .035 * luck(), autumn[Math.floor(luck() * autumn.length)]!, .012 + .26 * luck() * (1 - away / .95))
      }
    }
    if (inVilla) return { ...middle, items }
    for (const o of pines) for (let n = 0; n < 3; n++) {
      const a = luck() * 6.3, away = 1 + 2.6 * luck(), p = { x: o.x + away * Math.sin(a), z: o.z + away * Math.cos(a) }
      if (luck() < .5 && p.x >= x0 && p.x < x0 + cell && p.z >= z0 && p.z < z0 + cell && dryLand(p)) add('cone', p.x, p.z, .075 + .04 * luck(), white, .05)
    }
    if (pines.length > 1 && luck() < .16) {
      const c = spot(), tone = hats[Math.floor(luck() * 3)]!
      if (verge(c) > .5 && dryLand(c)) for (let n = 3 + Math.floor(luck() * 4); n > 0; n--) add('cap', c.x + .5 * (luck() - .5), c.z + .5 * (luck() - .5), .1 + .1 * luck(), tone)
    }
    const meadow = patches(middle.x, middle.z, 21, 31), garden = patches(middle.x, middle.z, 17, 47)
    if (!around.length && !tar) {
      if (meadow > .52) for (let n = Math.floor(luck() * 9 * (meadow - .4)); n > 0; n--) { const p = spot(); if (verge(p) > .25 && dryLand(p) && p.z > -25) add('puff', p.x, p.z, .24 + .14 * luck(), white) }
      if (garden > .55) for (let n = Math.floor(luck() * 12 * (garden - .42)); n > 0; n--) { const p = spot(); if (verge(p) > .25 && dryLand(p) && p.z > -25) add('bloom', p.x, p.z, .22 + .16 * luck(), petals[Math.floor(garden * 23) % petals.length]!) }
    }
    if (middle.z < -24) for (let n = Math.floor(luck() * 3.4); n > 0; n--) { const p = spot(); if (p.z < -25 && p.z > -31.5) add('shell', p.x, p.z, .045 + .05 * luck(), shells[Math.floor(luck() * 4)]!, .01) }
    return { ...middle, items }
  }
  function wake(i: number, j: number) {
    const id = key(i, j)
    if (awake.has(id)) return false
    const square = asleep.get(id) ?? scatter(i, j)
    asleep.delete(id)
    awake.set(id, square)
    for (const o of square.items) if (!o.gone) claim(o)
    return true
  }
  function settle(o: Item) {
    o.p.y = terrain.height(o.p) + (o.kind === 'leaf' ? .012 : o.kind === 'cone' ? .05 : .01)
    if (o.kind === 'leaf') flat(o.p, o.home.x * 9 + o.p.x * 5, o.q)
    o.v.set(0, 0, 0)
    o.air = false
    moving.delete(o)
  }
  function rest(id: number, square: Square) {
    awake.delete(id)
    for (const o of square.items) {
      if (o.air) settle(o)
      release(o)
    }
    asleep.set(id, square)
    if (asleep.size > 420) asleep.delete(asleep.keys().next().value!)
  }
  // Seeds or petals that leave a flower when something runs through it.
  function burst(o: Item, mover: Mover, n: number) {
    const airy = o.kind === 'puff', most = Math.floor(room.seed * share) - 1
    for (let k = 0; k < n; k++) {
      if (seeds.length >= most) release(seeds.shift()!)
      const seed: Item = {
        kind: 'seed', index: -1, tone: o.tone, size: airy ? .016 : .03, home: o.home, air: airy, ready: 0, gone: false, age: 0, q: new Quaternion(), spin: new Vector3(),
        p: new Vector3(o.p.x + .1 * (random() - .5), o.p.y + o.size * (1 + .3 * random()), o.p.z + .1 * (random() - .5)),
        v: new Vector3(Math.sin(mover.yaw) * mover.speed * .22 + 1.6 * (random() - .5), .5 + 1.1 * random(), -Math.cos(mover.yaw) * mover.speed * .22 + 1.6 * (random() - .5)),
      }
      seed.spin.set(random() * 8 - 4, random() * 8 - 4, random() * 8 - 4)
      claim(seed)
      seeds.push(seed)
    }
  }

  const count = { leaves: 0, hard: 0, soft: 0 }
  function press(m: Mover) {
    const pace = Math.abs(m.speed)
    if (pace < .7) return
    const east = Math.sin(m.yaw), south = -Math.cos(m.yaw), half = m.wide > .5 ? 2 : axle, wash = m.wide + pace * (m.wide > .5 ? .05 : .035)
    for (let i = Math.floor((m.x - 2.6) / cell); i <= Math.floor((m.x + 2.6) / cell); i++) for (let j = Math.floor((m.z - 2.6) / cell); j <= Math.floor((m.z + 2.6) / cell); j++)
      for (const o of awake.get(key(i, j))?.items ?? []) {
        if (o.gone || o.ready > 0) continue
        const dx = o.p.x - m.x, dz = o.p.z - m.z, along = dx * east + dz * south, across = -dx * south + dz * east
        const wide = o.kind === 'leaf' ? .2 + wash : m.wide + .09
        if (Math.abs(along) > half + .22 || Math.abs(across) > wide || (o.air && o.p.y - terrain.height(o.p) > .25)) continue
        o.ready = .3
        const side = Math.sign(across) || 1, force = Math.min(1.3, pace / 6)
        if (inPlace.has(o.kind)) {
          // The head bursts and only a bent stem is left, too small to see.
          burst(o, m, o.kind === 'puff' ? 13 : 5)
          o.gone = true
          release(o)
          count.soft++
          continue
        }
        const light = o.kind === 'leaf'
        const out = side * (.3 + random()) * force * (light ? 1 : 1.5), on = pace * (.15 + .3 * random())
        o.v.set(-south * out + east * on, (light ? .9 + 2 * random() : .5 + 1.3 * random()) * force, east * out + south * on)
        o.spin.set(random() * 9 - 4.5, random() * 9 - 4.5, random() * 9 - 4.5)
        o.air = true
        moving.add(o)
        if (light) count.leaves++
        else count.hard++
      }
  }

  let last: Point | undefined, pending: [number, number][] = []
  // Moves everything on and tells how much was stirred up. Cars passing by count as well.
  function update(dt: number, rider: Mover, others: readonly Mover[] = [], seconds = 0) {
    count.leaves = count.hard = count.soft = 0
    if (!last || Math.hypot(rider.x - last.x, rider.z - last.z) > 1.5) {
      const jump = !last || Math.hypot(rider.x - last.x, rider.z - last.z) > 30
      last = { x: rider.x, z: rider.z }
      for (const [id, square] of awake) if (Math.hypot(square.x - rider.x, square.z - rider.z) > reach + 5) rest(id, square)
      const ci = Math.floor(rider.x / cell), cj = Math.floor(rider.z / cell), n = Math.ceil(reach / cell)
      pending = []
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const away = Math.hypot((ci + i + .5) * cell - rider.x, (cj + j + .5) * cell - rider.z)
        if (away < reach && !awake.has(key(ci + i, cj + j))) pending.push([ci + i, cj + j])
      }
      if (jump) { for (const [i, j] of pending) wake(i, j); pending = [] }
    }
    // A few squares per frame keep up with any speed.
    for (let k = 0; k < 3 && pending.length; k++) wake(...pending.pop()!)
    if (dt > 0) {
      press(rider)
      for (const m of others) if (Math.hypot(m.x - rider.x, m.z - rider.z) < reach) press(m)
    }
    for (const o of moving) {
      o.ready -= dt
      const light = o.kind === 'leaf'
      if (light) {
        // Light and flat: they brake in the air and drift down.
        o.v.multiplyScalar(Math.exp(-1.7 * dt))
        o.v.y -= 2.9 * dt
        o.v.x += Math.sin(o.p.y * 7 + o.home.x) * 1.6 * dt
      } else o.v.y -= 9.81 * dt
      o.p.addScaledVector(o.v, dt)
      const floor = terrain.height(o.p) + (light ? .012 : .05)
      if (o.p.y <= floor && o.v.y < 0) {
        o.p.y = floor
        const pace = Math.hypot(o.v.x, o.v.z)
        if (light || (pace < .35 && o.v.y > -.7)) settle(o)
        else {
          o.v.set(o.v.x * Math.exp(-3 * dt) * .92, -o.v.y * .32, o.v.z * Math.exp(-3 * dt) * .92)
          if (o.v.y < .35) o.v.y = 0
          o.spin.set(o.v.z, 0, -o.v.x).multiplyScalar(8)
        }
      }
      const spin = o.spin.length()
      if (o.air && spin > .01) o.q.premultiply(turn.setFromAxisAngle(axis.copy(o.spin).divideScalar(spin), Math.min(.8, spin * dt))).normalize()
      draw(o)
    }
    for (let k = seeds.length - 1; k >= 0; k--) {
      const o = seeds[k]!, floor = terrain.height(o.p) + .01
      o.age += dt
      // Down floats off on the breeze; petals just fall.
      o.v.multiplyScalar(Math.exp((o.air ? -1.5 : -2.1) * dt))
      o.v.y += (o.air ? .12 : -2.4) * dt
      if (o.air) { o.v.x += .55 * dt * (1 + Math.sin(seconds * 1.3 + k)); o.v.z += .4 * dt * Math.sin(seconds * 1.9 + k * 2) }
      o.p.addScaledVector(o.v, dt)
      if (o.p.y < floor) { o.p.y = floor; o.v.set(0, 0, 0) }
      const spin = o.spin.length()
      if (o.p.y > floor && spin > .01) o.q.premultiply(turn.setFromAxisAngle(axis.copy(o.spin).divideScalar(spin), spin * dt)).normalize()
      if (o.age > (o.air ? 5 : 9)) { release(o); seeds.splice(k, 1) } else draw(o)
    }
    return count
  }
  return { root, update, items: () => [...awake.values()].flatMap(o => o.items), seeds }
}
