import { BufferGeometry, Color, Euler, Float32BufferAttribute, Group, InstancedMesh, Matrix4, MeshLambertMaterial, OctahedronGeometry, Quaternion, Vector3 } from 'three'
import type { Point, Terrain } from '../core/contracts'
import { patches } from './growth'
import { lampGlow } from './materials'
import { roadAt, townRoad } from './roads'

const wings = ['#f0a83c', '#7fb8e0', '#fdf6ea', '#e58aa8', '#d9574a', '#c9d86a'].map(c => new Color(c)), range = 20

// Butterflies over the flowers by day and fireflies in the grass after dark, around the rider.
export function createCritters(terrain: Pick<Terrain, 'height'>, count = 22, sparks = 46, random = Math.random) {
  const root = new Group(), wing = new BufferGeometry()
  // One wing; the other is its mirror image.
  wing.setAttribute('position', new Float32BufferAttribute([0, 0, .5, 1, 0, .95, .8, 0, 0, 0, 0, .1, .8, 0, 0, .62, 0, -.7, 0, 0, .1, .62, 0, -.7, 0, 0, -.4], 3))
  wing.setIndex([0, 1, 2, 0, 2, 1, 3, 4, 5, 3, 5, 4, 6, 7, 8, 6, 8, 7])
  wing.computeVertexNormals()
  const flutter = new InstancedMesh(wing, new MeshLambertMaterial({ flatShading: true }), count * 2)
  const glow = new InstancedMesh(new OctahedronGeometry(1), lampGlow(), sparks), gold = new Color('#d8f27a')
  for (const mesh of [flutter, glow]) { mesh.frustumCulled = false; root.add(mesh) }
  const far = () => ({ x: 1e6, y: 0, z: 1e6, seed: random() * 40, fear: 0, vx: 0, vz: 0 })
  const flyers = Array.from({ length: count }, (_, i) => { for (const s of [0, 1]) flutter.setColorAt(i * 2 + s, wings[i % wings.length]!); return far() })
  const lights = Array.from({ length: sparks }, (_, i) => { glow.setColorAt(i, gold); return far() })
  const matrix = new Matrix4(), at = new Vector3(), turn = new Quaternion(), euler = new Euler(0, 0, 0, 'YXZ'), scale = new Vector3(), hidden = new Matrix4().makeScale(0, 0, 0)
  const spot = (rider: Point, inner: number) => { const a = random() * 6.3, r = inner + (range - inner) * Math.sqrt(random()); return { x: rider.x + r * Math.sin(a), z: rider.z + r * Math.cos(a) } }
  const green = (p: Point) => p.z > -24 && townRoad(p) > 7.5 && !roadAt(p, 0)

  function update(dt: number, seconds: number, night: number, rain: number, rider: Point & { speed: number }) {
    const day = night < .3 && rain < .3, dark = night > .55 && rain < .3
    flutter.visible = day
    glow.visible = dark
    if (day) flyers.forEach((o, i) => {
      if (Math.hypot(o.x - rider.x, o.z - rider.z) > range + 6) {
        // Another one turns up over some flowers.
        const p = spot(rider, 9)
        if (green(p) && patches(p.x, p.z, 17, 47) > .5) Object.assign(o, p, { vx: 0, vz: 0, fear: 0 })
        else { o.x = 1e6; for (const s of [0, 1]) flutter.setMatrixAt(i * 2 + s, hidden); return }
      }
      const dx = o.x - rider.x, dz = o.z - rider.z, away = Math.hypot(dx, dz) || 1
      if (away < 2.2 + Math.abs(rider.speed) * .3) o.fear = 1.4
      o.fear = Math.max(0, o.fear - dt)
      const t = seconds + o.seed, push = o.fear ? 3.4 : 0
      o.vx += (.9 * Math.sin(t * 1.1) + .6 * Math.sin(t * 2.7 + o.seed) + dx / away * push - o.vx) * Math.min(1, dt * 3)
      o.vz += (.9 * Math.cos(t * .9 + o.seed) + .6 * Math.cos(t * 2.3) + dz / away * push - o.vz) * Math.min(1, dt * 3)
      o.x += o.vx * dt
      o.z += o.vz * dt
      const y = terrain.height(o) + .55 + .3 * Math.sin(t * 1.7) + .12 * Math.sin(t * 5.3) + o.fear * .5, yaw = Math.atan2(o.vx, o.vz), beat = .25 + 1.05 * Math.abs(Math.sin(seconds * (o.fear ? 15 : 10) + o.seed))
      for (const s of [0, 1]) flutter.setMatrixAt(i * 2 + s, matrix.compose(at.set(o.x, y, o.z), turn.setFromEuler(euler.set(0, yaw, (s ? -1 : 1) * beat)), scale.set(s ? -.085 : .085, .085, .085)))
    })
    if (dark) lights.forEach((o, i) => {
      if (Math.hypot(o.x - rider.x, o.z - rider.z) > range + 4) {
        const p = spot(rider, 3)
        if (green(p)) Object.assign(o, p)
        else { o.x = 1e6; glow.setMatrixAt(i, hidden); return }
      }
      const t = seconds * .6 + o.seed, blink = Math.max(0, Math.sin(seconds * 1.4 + o.seed * 3)) ** 2
      o.x += .35 * Math.sin(t * 1.3) * dt
      o.z += .35 * Math.cos(t * 1.1 + o.seed) * dt
      glow.setMatrixAt(i, matrix.compose(at.set(o.x, terrain.height(o) + .5 + .4 * Math.sin(t), o.z), turn.identity(), scale.setScalar(.042 * blink)))
    })
    if (day) flutter.instanceMatrix.needsUpdate = true
    if (dark) glow.instanceMatrix.needsUpdate = true
  }
  return { root, update, flyers }
}
