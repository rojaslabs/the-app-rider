import {
  Color, ConeGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Euler, Vector3,
} from 'three'
import type { Point, Terrain } from '../core/contracts'

// Spots along the usual rides: main street, bakery, shore road and meadow.
const spots: readonly Point[] = [
  { x: 1.6, z: 14 }, { x: -1.8, z: -7 }, { x: 11, z: -23 }, { x: 13, z: 9 }, { x: 30, z: -25 }, { x: 43, z: 6 },
  // The quay, the square, the fair, the hermitage and the beach.
  { x: 398, z: -17 }, { x: 368, z: -16 }, { x: 350, z: 25 }, { x: 247, z: 291 }, { x: 45, z: 456 }, { x: 222, z: -25 },
  // Isla Brisa: Mercado de los Colores and Plaza de los Tilos.
  { x: 100, z: -206 }, { x: 99.6, z: -222 }, { x: -1, z: -204 },
]
const perFlock = 7

export function createPigeons(terrain: Pick<Terrain, 'height'>) {
  const flocks = spots.map((spot, f) => ({
    spot, mode: 'ground' as 'ground' | 'air' | 'landing', calm: 0,
    birds: Array.from({ length: perFlock }, (_, i) => {
      const a = i * 2.4 + f, r = .35 + .33 * Math.sqrt(i) * 1.3
      const x = spot.x + r * Math.sin(a), z = spot.z + r * Math.cos(a)
      const home = new Vector3(x, terrain.height({ x, z }), z)
      return { home, p: home.clone(), v: new Vector3(), yaw: a * 3, wait: 0, seed: f * 7 + i, down: true }
    }),
  }))
  const count = spots.length * perFlock
  const root = new Group()
  const material = new MeshLambertMaterial({ flatShading: true })
  const mesh = (geometry: IcosahedronGeometry | ConeGeometry, n = count) => {
    const batch = new InstancedMesh(geometry, material, n)
    batch.castShadow = true
    batch.frustumCulled = false
    root.add(batch)
    return batch
  }
  const bodies = mesh(new IcosahedronGeometry(1, 1)), heads = mesh(new IcosahedronGeometry(1))
  const wings = mesh(new ConeGeometry(1, 1, 3).rotateZ(-Math.PI / 2).translate(.5, 0, 0), count * 2)
  const greys = ['#8d98a8', '#a8b0ba', '#6f7c8e', '#d9d5cc'].map(c => new Color(c))
  for (let i = 0; i < count; i++) {
    bodies.setColorAt(i, greys[i % 4]!)
    heads.setColorAt(i, new Color(i % 4 === 3 ? '#cfc9bd' : '#4d6a72'))
    for (const s of [0, 1]) wings.setColorAt(i * 2 + s, greys[(i + 1) % 4]!)
  }

  const base = new Matrix4(), part = new Matrix4(), turn = new Quaternion(), euler = new Euler()
  const place = (x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) =>
    part.compose(new Vector3(x, y, z), turn.setFromEuler(euler.set(rx, ry, rz)), new Vector3(w, h, d)).premultiply(base)
  const goal = new Vector3()

  // Returns how many flocks took off. `bell` reaches much further than the wheels.
  function update(dt: number, seconds: number, rider: Point, speed: number, bell: boolean) {
    let startled = 0
    let index = 0
    for (const flock of flocks) {
      const distance = Math.hypot(flock.spot.x - rider.x, flock.spot.z - rider.z)
      const scared = distance < (bell ? 15 : Math.abs(speed) > .6 ? 2.4 + Math.abs(speed) * .4 : 0)
      if (scared && flock.mode !== 'air') {
        flock.mode = 'air'
        startled++
        for (const bird of flock.birds) {
          bird.wait = .28 * ((bird.seed * .618) % 1)
          bird.v.set(bird.p.x - rider.x, 0, bird.p.z - rider.z).normalize().multiplyScalar(2.4).setY(3.6)
        }
      }
      flock.calm = scared || distance < 16 ? 0 : flock.calm + dt
      if (flock.mode === 'air' && flock.calm > 6) flock.mode = 'landing'
      for (const bird of flock.birds) {
        const flying = flock.mode !== 'ground' && (bird.wait -= dt) <= 0 && !(flock.mode === 'landing' && bird.down)
        if (flying) {
          bird.down = false
          if (flock.mode === 'air') {
            const a = seconds * .75 + bird.seed * .5
            goal.set(flock.spot.x + 7 * Math.sin(a), bird.home.y + 7.5 + Math.sin(bird.seed) * 1.2, flock.spot.z + 7 * Math.cos(a))
          } else goal.copy(bird.home)
          const reach = goal.sub(bird.p).length()
          if (flock.mode === 'landing' && reach < .12) {
            bird.p.copy(bird.home)
            bird.down = true
          } else {
            goal.multiplyScalar(Math.min(6.5, reach * 1.6 + .4) / (reach || 1))
            bird.v.lerp(goal, 1 - Math.exp(-2.2 * dt))
            bird.p.addScaledVector(bird.v, dt)
            bird.p.y = Math.max(bird.p.y, terrain.height(bird.p))
            if (Math.hypot(bird.v.x, bird.v.z) > .2) bird.yaw = Math.atan2(-bird.v.x, -bird.v.z)
          }
        }
        const air = !bird.down
        // On the ground: quick pecks with pauses, a small turn between them.
        const beat = seconds * 1.3 + bird.seed * 1.7
        const peck = air ? 0 : Math.max(0, Math.sin(beat * 5)) * Number(Math.sin(beat) > .1)
        const flap = air ? Math.sin(seconds * 34 + bird.seed) * .95 : 0
        base.makeRotationY(bird.yaw + (air ? 0 : .5 * Math.sin(Math.floor(beat / 6.28) * 2.4))).setPosition(bird.p)
        const lift = air ? .06 : .13
        bodies.setMatrixAt(index, place(0, lift, 0, .068, .068, .135, air ? .1 : .28 - .3 * peck))
        heads.setMatrixAt(index, place(0, lift + (air ? .05 : .1 - .16 * peck), -.13 - .03 * peck, .036, .04, .045))
        for (const s of [0, 1]) {
          const side = s ? 1 : -1
          wings.setMatrixAt(index * 2 + s, air
            ? place(side * .04, lift + .03, 0, .27, .018, .085, 0, s ? 0 : Math.PI, flap * (s ? 1 : 1))
            : place(side * .062, lift + .01, .03, .16, .03, .05, 0, -Math.PI / 2, 0))
        }
        index++
      }
      if (flock.mode === 'landing' && flock.birds.every(bird => bird.down)) flock.mode = 'ground'
    }
    for (const batch of [bodies, heads, wings]) batch.instanceMatrix.needsUpdate = true
    return startled
  }
  update(0, 0, { x: 1e6, z: 0 }, 0, false)
  return { root, update, flocks }
}
