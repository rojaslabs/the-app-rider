import {
  Color, Group, IcosahedronGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, RingGeometry, Vector3,
} from 'three'
import type { Point } from '../core/contracts'
import { height } from './relief'
import { waterAt, type Water } from './water'

export type Wader = Point & {
  yaw: number, speed: number
  wet: number // 0..1, how soaked the streets are
  shower?: boolean // standing right under a waterfall
  aloft?: boolean // both wheels off the ground
}
const axle = .59, drops = 320, rings = 64
const hidden = new Matrix4().makeScale(0, 0, 0)
const up = new Vector3(0, 1, 0)

// Water disturbed by the wheels: fans of drops, spreading rings and dripping tyres.
export function createSplash(at: (p: Point, wet: number) => Water | undefined = waterAt, floor: (p: Point) => number = height, random = Math.random) {
  const root = new Group()
  root.name = 'splash'
  const spray = new InstancedMesh(new IcosahedronGeometry(1),
    new MeshLambertMaterial({ color: '#e6f6fd', flatShading: true, transparent: true, opacity: .82, depthWrite: false }), drops)
  const beads = Array.from({ length: drops }, () => ({ p: new Vector3(), v: new Vector3(), size: 0, level: 0 }))
  const circle = new RingGeometry(.88, 1, 36).rotateX(-Math.PI / 2), fade = new InstancedBufferAttribute(new Float32Array(rings), 1)
  circle.setAttribute('fade', fade)
  const foam = new MeshLambertMaterial({ color: new Color('#effaff'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })
  foam.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float fade;\nvarying float vFade;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;')
    shader.fragmentShader = 'varying float vFade;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;')
  }
  const ripples = new InstancedMesh(circle, foam, rings)
  const waves = Array.from({ length: rings }, () => ({ p: new Vector3(), tilt: new Quaternion(), drift: { x: 0, z: 0 } as Point, age: 1, life: 1, size: 0, power: 0 }))
  for (const mesh of [spray, ripples]) {
    mesh.frustumCulled = false
    for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, hidden)
    root.add(mesh)
  }
  const matrix = new Matrix4(), turn = new Quaternion(), way = new Vector3(), scale = new Vector3()
  const jitter = () => random() - .5
  let nextDrop = 0, nextRing = 0, owed = 0, travelled = 0, before = false, soaked = 0

  function drop(from: Point, water: Water, east: number, north: number, pace: number, lift: number) {
    const bead = beads[nextDrop++ % drops]!, side = random() < .5 ? -1 : 1, force = Math.min(1.25, .25 + pace / 6)
    // Two fans, thrown outwards and a little ahead of the tyre.
    const out = side * (.45 + 1.5 * random()) * force, on = pace * (.12 + .4 * random())
    bead.p.set(from.x - north * side * .06 + jitter() * .12, water.level + .02, from.z + east * side * .06 + jitter() * .12)
    bead.v.set(-north * out + east * on, (.9 + 2.1 * random()) * force * lift, east * out + north * on)
    bead.size = (.013 + .036 * random() ** 2) * (water.kind === 'puddle' ? .75 : 1)
    bead.level = water.level
  }
  function ripple(from: Point, water: Water, size: number, power: number) {
    const wave = waves[nextRing++ % rings]!, reach = .3
    way.set(floor({ x: from.x - reach, z: from.z }) - floor({ x: from.x + reach, z: from.z }), 2 * reach,
      floor({ x: from.x, z: from.z - reach }) - floor({ x: from.x, z: from.z + reach })).normalize()
    // Pools lie flat whatever is below; thin water follows the ground.
    wave.tilt.setFromUnitVectors(up, water.kind === 'pool' ? up : way)
    wave.p.set(from.x, water.level + .012, from.z)
    Object.assign(wave, { age: 0, life: .8 + .5 * random(), size, power, drift: water.drift })
  }

  // `entered` is the force of a plunge this frame; `wading` tells how much water is moving, 0..1.
  function update(dt: number, ride: Wader) {
    const pace = Math.abs(ride.speed), east = Math.sin(ride.yaw), north = -Math.cos(ride.yaw)
    const touching = ride.aloft ? [] : [axle, -axle].flatMap(d => {
      const p = { x: ride.x + east * d, z: ride.z + north * d }, water = at(p, ride.wet)
      return water ? [{ p, water, front: d >= 0 }] : []
    })
    const first = touching[0], inside = !!first
    let entered = 0
    if (first && !before && pace > .8) {
      entered = Math.min(1, pace / 7) * (first.water.kind === 'puddle' ? .55 : 1)
      for (let i = 0; i < 90 * entered; i++) drop(first.p, first.water, east, north, pace, 1.35)
      ripple(first.p, first.water, .9, .5)
    }
    before = inside
    soaked = inside ? 1 : Math.max(0, soaked - dt * Math.max(.25, pace / 9))
    if (inside) {
      travelled += pace * dt
      owed = Math.min(16, owed + (pace > .4 ? pace * dt * (first!.water.kind === 'puddle' ? 10 : 34) : 0))
      for (; owed >= 1; owed--) {
        const wheel = touching[Math.floor(random() * touching.length)]!
        drop(wheel.p, wheel.water, east, north, pace, wheel.front ? 1 : .75)
      }
      if (travelled > .8) {
        travelled = 0
        for (const { p, water } of touching) ripple(p, water, .45 + .07 * pace, .3)
      }
    }
    // Water breaking over the shoulders of whoever stops under a fall.
    if (ride.shower) for (let i = 0; i < 3; i++) {
      const bead = beads[nextDrop++ % drops]!, a = random() * Math.PI * 2, ground = floor(ride)
      bead.p.set(ride.x + Math.sin(a) * .2, ground + 1.45 + .25 * random(), ride.z + Math.cos(a) * .2)
      bead.v.set(Math.sin(a) * (.6 + 1.6 * random()), .5 + 1.3 * random(), Math.cos(a) * (.6 + 1.6 * random()))
      bead.size = .014 + .03 * random()
      bead.level = ground + .2
    }
    beads.forEach((bead, i) => {
      if (!bead.size) return
      bead.v.y -= 9.81 * dt
      bead.p.addScaledVector(bead.v, dt)
      if (bead.v.y < 0 && bead.p.y < Math.min(bead.level, floor(bead.p) + .1)) {
        bead.size = 0
        spray.setMatrixAt(i, hidden)
        return
      }
      const fast = bead.v.length()
      turn.setFromUnitVectors(up, way.copy(bead.v).divideScalar(fast || 1))
      spray.setMatrixAt(i, matrix.compose(bead.p, turn, scale.set(bead.size, bead.size * (1 + .45 * fast), bead.size)))
    })
    spray.instanceMatrix.needsUpdate = true
    waves.forEach((wave, i) => {
      if (wave.age >= 1) return
      wave.age = Math.min(1, wave.age + dt / wave.life)
      wave.p.x += wave.drift.x * dt
      wave.p.z += wave.drift.z * dt
      const size = wave.size * (.15 + .85 * Math.sqrt(wave.age))
      fade.setX(i, wave.power * (1 - wave.age) ** 1.4)
      ripples.setMatrixAt(i, wave.age < 1 ? matrix.compose(wave.p, wave.tilt, scale.set(size, 1, size)) : hidden)
    })
    ripples.instanceMatrix.needsUpdate = fade.needsUpdate = true
    return { entered, wading: inside ? Math.min(1, pace / 6) : 0, soaked: inside ? 0 : soaked, inside: inside && first!.water.kind !== 'puddle' }
  }
  return { root, update }
}
