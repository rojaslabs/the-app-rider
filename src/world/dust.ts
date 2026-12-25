import {
  Color, ConeGeometry, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial, PlaneGeometry, Quaternion,
  Vector3, type BufferGeometry, type Material,
} from 'three'
import type { Point, Terrain } from '../core/contracts'
import { dustOf, type Ground } from './tracks'

const hidden = new Matrix4().makeScale(0, 0, 0), up = new Vector3(0, 1, 0)

// Soft round clouds that always face the camera, lit from above like the ground they come from.
function mist() {
  const material = new MeshLambertMaterial({ transparent: true, depthWrite: false })
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float thin; varying float vThin; varying vec2 vSpot;\n' + shader.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.); vThin = thin; vSpot = position.xy;')
      .replace('#include <project_vertex>', `
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        mvPosition.xy += position.xy * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * mvPosition;`)
    shader.fragmentShader = 'varying float vThin; varying vec2 vSpot;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rim = max(0., 1. - dot(vSpot, vSpot));
        diffuseColor.a *= vThin * rim * rim;`)
  }
  return material
}

type Bit = { p: Vector3, v: Vector3, q: Quaternion, spin: Vector3, size: Vector3, age: number, life: number, thin: number }
export type Throw = {
  colour: string, v: Vector3, size: Vector3, life: number
  thin?: number // how much of a cloud can be seen, 0..1
  spin?: number // turns of something flat
}
// One kind of thing flying about. `pull` is its weight and `drag` how soon the air stops it.
function swarm(shape: BufferGeometry, material: Material, most: number, { pull, drag, swell = false, lift = 0 }: { pull: number, drag: number, swell?: boolean, lift?: number }, height: Terrain['height'], random: () => number) {
  const mesh = new InstancedMesh(shape, material, most), thin = new InstancedBufferAttribute(new Float32Array(most), 1)
  const matrix = new Matrix4(), turn = new Quaternion(), scale = new Vector3(), place = new Vector3(), axis = new Vector3(), shade = new Color()
  const bits: Bit[] = Array.from({ length: most }, () => ({ p: new Vector3(), v: new Vector3(), q: new Quaternion(), spin: new Vector3(), size: new Vector3(), age: 1, life: 1, thin: 0 }))
  shape.setAttribute('thin', thin)
  mesh.frustumCulled = mesh.visible = false
  bits.forEach((_, i) => { mesh.setMatrixAt(i, hidden); mesh.setColorAt(i, shade) })
  let next = 0
  return {
    mesh,
    get alive() { return bits.filter(o => o.age < 1).length },
    add(from: Point, { colour, v, size, life, thin = 1, spin = 0 }: Throw) {
      const index = next++ % most, bit = bits[index]!, jitter = () => random() - .5
      bit.p.set(from.x + jitter() * .12, height(from) + .03, from.z + jitter() * .12)
      bit.v.copy(v)
      bit.size.copy(size)
      bit.q.setFromAxisAngle(up, random() * 6.3)
      bit.spin.set(jitter(), jitter(), jitter()).multiplyScalar(2 * spin)
      Object.assign(bit, { age: 0, life, thin })
      mesh.setColorAt(index, shade.set(colour).multiplyScalar(.88 + .24 * random()))
      mesh.instanceColor!.needsUpdate = true
    },
    update(dt: number) {
      if (!mesh.visible && bits.every(o => o.age >= 1)) return
      let alive = false
      bits.forEach((bit, i) => {
        if (bit.age >= 1) return
        bit.age = Math.min(1, bit.age + dt / bit.life)
        alive ||= bit.age < 1
        bit.v.multiplyScalar(Math.exp(-drag * dt))
        bit.v.y -= pull * dt
        bit.p.addScaledVector(bit.v, dt)
        // Clouds never come down, and what lies still or goes up needs no ground.
        const falling = !swell && bit.v.y < 0, ground = falling ? height(bit.p) + .012 : 0, turning = bit.spin.length()
        if (falling && bit.p.y <= ground) {
          // It stays where it falls until it is gone.
          bit.p.y = ground
          bit.v.set(0, 0, 0)
          bit.spin.set(0, 0, 0)
        } else if (turning) bit.q.premultiply(turn.setFromAxisAngle(axis.copy(bit.spin).normalize(), turning * dt))
        // Clouds swell and thin out; solid things shrink at the very end.
        const grown = swell ? .45 + 1.25 * Math.sqrt(bit.age) : Math.min(1, 5 - 5 * bit.age)
        scale.copy(bit.size).multiplyScalar(grown)
        thin.setX(i, bit.thin * Math.min(1, bit.age * 9) * (1 - bit.age) ** 1.3)
        // A cloud rests on the ground instead of being cut by it.
        mesh.setMatrixAt(i, bit.age < 1 ? matrix.compose(place.copy(bit.p).setY(bit.p.y + lift * scale.x), bit.q, scale) : hidden)
      })
      mesh.visible = alive
      mesh.instanceMatrix.needsUpdate = thin.needsUpdate = true
    },
  }
}

// What each ground gives up for every metre ridden over it: clouds, crumbs and blades.
type Give = { cloud: number, crumbs: number, blades: number, tints?: readonly string[] }
const nothing: Give = { cloud: 0, crumbs: 0, blades: 0 }
const straw = ['#e3c96c', '#cfb25a', '#f0dfa0'], meadow = ['#7fae38', '#c9e07a', '#93bf49', '#5f8f34', '#e2d98c'], petals = ['#f4ecff', '#b48be0', '#ffd65c', '#ff9fb2']
export const gives: Readonly<Record<Ground, Give>> = {
  asphalt: nothing, paving: nothing, boards: nothing,
  gravel: { cloud: 5, crumbs: 7, blades: 0 },
  sand: { cloud: 2.6, crumbs: 11, blades: 0 },
  grass: { cloud: 0, crumbs: .5, blades: 12, tints: meadow },
  soil: { cloud: 3.5, crumbs: 4, blades: 5, tints: straw },
  rock: { cloud: 2.6, crumbs: 3, blades: 0 },
}
const water = '#d3e2ec', mud = '#6f5234'

export type Tread = {
  yaw: number, speed: number
  skid: number // 0..1
  bump: number // 0..1, knock this frame
  wet: number // 0..1
}
// Small things thrown up by both wheels, with the colour of what lies below.
export function createDust(terrain: Pick<Terrain, 'height'>, random = Math.random) {
  const root = new Group(), height = (p: Point) => terrain.height(p)
  const solid = () => new MeshLambertMaterial({ flatShading: true })
  const clouds = swarm(new PlaneGeometry(2, 2), mist(), 130, { pull: -.12, drag: 2.6, swell: true, lift: .8 }, height, random)
  const crumbs = swarm(new IcosahedronGeometry(1), solid(), 160, { pull: 9.8, drag: .5 }, height, random)
  const blades = swarm(new ConeGeometry(1, 1, 3), solid(), 150, { pull: 4.6, drag: 1.5 }, height, random)
  root.add(clouds.mesh, crumbs.mesh, blades.mesh)
  const pale = new Color(), cream = new Color('#fff3da')
  const owed = { cloud: 0, crumbs: 0, blades: 0 }, v = new Vector3(), size = new Vector3(), pick = <V>(list: readonly V[]) => list[Math.floor(random() * list.length)]!
  // Out to one side, up, and a little along with the bicycle.
  const fling = ({ yaw, speed }: Tread, out: number, rise: number, along: number) => {
    const side = (random() < .5 ? -1 : 1) * out * (.35 + random()), on = speed * along * (.4 + random())
    return v.set(Math.cos(yaw) * side + Math.sin(yaw) * on, rise * (.55 + .8 * random()), Math.sin(yaw) * side - Math.cos(yaw) * on)
  }
  const throwCloud = (at: Point, ride: Tread, ground: Ground, force: number) => {
    // Paler than the ground, or nobody would see it over its own colour.
    const colour = '#' + pale.set(dustOf(ground, ride.skid > .05)).lerp(cream, .34).getHexString()
    clouds.add(at, { colour, v: fling(ride, 1.15, .55, .2), size: size.setScalar((.13 + .25 * random() ** 1.5) * (.7 + .6 * force)), life: .8 + .9 * random(), thin: (.3 + .32 * random()) * (.7 + .5 * force) })
  }
  const throwCrumb = (at: Point, ride: Tread, ground: Ground, force: number, damp: boolean) => {
    crumbs.add(at, { colour: damp ? mud : dustOf(ground, true), v: fling(ride, .7, 1.3 + 1.3 * force, .12), size: size.setScalar(.013 + .021 * random() ** 2), life: .85, spin: 6 })
  }
  const throwBlade = (at: Point, ride: Tread, tints: readonly string[], force: number) => {
    const petal = tints === meadow && random() < .1
    if (petal) size.set(.035, .06, .01)
    else size.set(.014 + .009 * random(), .13 + .12 * random(), .004)
    blades.add(at, { colour: pick(petal ? petals : tints), v: fling(ride, .95, 1.6 + 1.3 * force, .3), size, life: 1.1 + .5 * random(), spin: 9 })
  }
  const throwDrop = (at: Point, ride: Tread, colour: string) => {
    crumbs.add(at, { colour, v: fling(ride, .5, 1.5, .2), size: size.setScalar(.012 + .014 * random()), life: .5 })
  }
  // The rear wheel does most of the digging.
  function update(dt: number, front: Point, rear: Point, ground: Ground, ride: Tread, still = false) {
    const pace = Math.abs(ride.speed), { cloud, crumbs: loose, blades: green, tints } = gives[ground], { skid, bump, wet } = ride
    if (!still && pace > .8) {
      const metres = pace * dt, force = Math.min(1, pace / 7), damp = wet > .3, soft = loose > 0
      owed.cloud += damp ? 0 : metres * cloud * force + 42 * skid * dt + (soft ? 9 * bump : 0)
      owed.crumbs += metres * loose + (soft ? 30 * skid * dt + 12 * bump : 0) + (damp && ground !== 'grass' ? metres * 4 * wet : 0)
      owed.blades += metres * green * (damp ? .6 : 1) + (green ? 24 * skid * dt + 12 * bump : 0)
      const at = () => random() < .3 && !skid ? front : rear
      for (; owed.cloud >= 1; owed.cloud--) throwCloud(at(), ride, ground, Math.max(force, skid))
      for (; owed.crumbs >= 1; owed.crumbs--) {
        if (soft && (!damp || random() < .6)) throwCrumb(at(), ride, ground, force, damp)
        else throwDrop(at(), ride, water)
      }
      for (; owed.blades >= 1; owed.blades--) throwBlade(at(), ride, tints!, force)
    }
    for (const kind of [clouds, crumbs, blades]) kind.update(dt)
  }
  return { root, update, get count() { return { clouds: clouds.alive, crumbs: crumbs.alive, blades: blades.alive } } }
}
