import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, OctahedronGeometry, Quaternion, Vector3,
} from 'three'
import type { Point } from '../core/contracts'
import type { Keepsake, Stamp } from '../data/postcards'
import { botanicPond } from './country'
import { lampGlow } from './materials'
import { groundHeight } from './relief'
import { fair } from './stops/plain'

const fireworkCols = ['#ffd966', '#ff7b7b', '#7de8e0', '#f598d2', '#ffad5c']
const balloonCols = ['#d9574a', '#2f8f9a', '#e0a33c']

// Physical stamp posts, hidden keepsakes and time-of-day world events (night lotus lanterns,
// fairground fireworks & dawn hot-air balloons).
export function createLivingWorld(stamps: readonly Stamp[], keepsakes: readonly Keepsake[]) {
  const root = new Group()
  root.name = 'living'

  const woodMat = new MeshLambertMaterial({ color: '#7a5638', flatShading: true })
  const roofMat = new MeshLambertMaterial({ color: '#b84637', flatShading: true })
  const creamMat = new MeshLambertMaterial({ color: '#f6ead0', flatShading: true })
  const goldGlow = lampGlow()
  goldGlow.color.set('#ffd966')
  const doneGlow = lampGlow()
  doneGlow.color.set('#7de0a6')

  // 1. Route Stamp Posts (postes de sellos de madera con buzón y farolillo).
  const postGeo = new CylinderGeometry(.08, .1, 1.85, 8)
  const boxGeo = new BoxGeometry(.48, .44, .36)
  const roofGeo = new ConeGeometry(.44, .34, 4)
  const lampGeo = new OctahedronGeometry(.14)
  const stampNodes = stamps.map(s => {
    const g = new Group()
    g.position.set(s.x, groundHeight(s), s.z)
    const pole = new Mesh(postGeo, woodMat)
    pole.position.y = .92
    pole.castShadow = pole.receiveShadow = true
    const box = new Mesh(boxGeo, creamMat)
    box.position.y = 1.48
    box.castShadow = box.receiveShadow = true
    const roof = new Mesh(roofGeo, roofMat)
    roof.position.y = 1.86
    roof.rotation.y = Math.PI / 4
    roof.castShadow = true
    const beacon = new Mesh(lampGeo, goldGlow)
    beacon.position.y = 2.18
    g.add(pole, box, roof, beacon)
    root.add(g)
    return { id: s.id, group: g, beacon }
  })

  // 2. Hidden Keepsakes (objetos perdidos que giran suavemente con un halo cálido).
  const keepGeo = new OctahedronGeometry(.26)
  const ringGeo = new CylinderGeometry(.38, .38, .03, 12)
  const ringMat = new MeshBasicMaterial({ color: '#ffe48c', transparent: true, opacity: .45 })
  const keepsakeNodes = keepsakes.map(k => {
    const g = new Group()
    const baseY = groundHeight(k)
    g.position.set(k.x, baseY, k.z)
    const item = new Mesh(keepGeo, new MeshLambertMaterial({ color: k.color, flatShading: true }))
    item.position.y = .58
    item.castShadow = true
    const halo = new Mesh(ringGeo, ringMat)
    halo.position.y = .08
    g.add(item, halo)
    root.add(g)
    return { id: k.id, group: g, item }
  })

  // 3. Night Floating Lanterns on Jardín Botánico pond (linternas flotantes nocturnas).
  const lanternGroup = new Group()
  const lanternBase = new CylinderGeometry(.16, .14, .05, 8)
  const lanternBody = new CylinderGeometry(.11, .13, .22, 8)
  const lanternGlowMat = new MeshBasicMaterial({ color: '#ffdf8c' })
  const lanterns = Array.from({ length: 10 }, (_, i) => {
    const a = i / 10 * Math.PI * 2 + .35
    const r = 1.6 + (i % 3) * .85
    const g = new Group()
    const base = new Mesh(lanternBase, woodMat)
    const body = new Mesh(lanternBody, lanternGlowMat)
    body.position.y = .13
    g.add(base, body)
    lanternGroup.add(g)
    return { g, a, r, phase: i * 1.1 }
  })
  lanternGroup.visible = false
  root.add(lanternGroup)

  // 4. Gentle Night Fireworks over Feria del Llano (fuegos artificiales nocturnos).
  const sparkCount = 28
  const sparkGeo = new IcosahedronGeometry(.18, 0)
  const sparkMat = new MeshBasicMaterial({ color: '#ffffff' })
  const sparks = new InstancedMesh(sparkGeo, sparkMat, sparkCount)
  sparks.frustumCulled = false
  sparks.visible = false
  const sparkDirs = Array.from({ length: sparkCount }, (_, i) => {
    const phi = Math.acos(1 - 2 * (i + .5) / sparkCount)
    const theta = Math.PI * (1 + Math.sqrt(5)) * i
    return new Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta))
  })
  for (let i = 0; i < sparkCount; i++) sparks.setColorAt(i, new Color(fireworkCols[i % fireworkCols.length]!))
  root.add(sparks)

  // 5. Dawn Hot-Air Balloons drifting over the valley (globos al amanecer).
  const balloonGroup = new Group()
  const envGeo = new IcosahedronGeometry(3.2, 1)
  const basketGeo = new BoxGeometry(1.1, .9, 1.1)
  const dawnBalloons = [
    { x: 210, z: 360, baseH: 36, speed: .14, col: balloonCols[0]! },
    { x: 325, z: 420, baseH: 44, speed: .11, col: balloonCols[1]! },
    { x: 140, z: 480, baseH: 39, speed: .13, col: balloonCols[2]! },
  ].map((b, i) => {
    const g = new Group()
    const env = new Mesh(envGeo, new MeshLambertMaterial({ color: b.col, flatShading: true }))
    env.scale.set(1, 1.28, 1)
    env.position.y = 5.4
    const basket = new Mesh(basketGeo, woodMat)
    basket.position.y = .5
    g.add(env, basket)
    balloonGroup.add(g)
    return { ...b, g, phase: i * 2.1 }
  })
  balloonGroup.visible = false
  root.add(balloonGroup)

  const matrix = new Matrix4(), pos = new Vector3(), quat = new Quaternion(), scl = new Vector3()
  const fairBaseY = groundHeight(fair)

  return {
    root,
    sync(stamped: ReadonlySet<string>, found: ReadonlySet<string>) {
      for (const s of stampNodes) {
        s.beacon.material = stamped.has(s.id) ? doneGlow : goldGlow
      }
      for (const k of keepsakeNodes) {
        k.group.visible = !found.has(k.id)
      }
    },
    update(seconds: number, hour: number, night: number, rider: Point) {
      // Bob beacons & spin visible keepsakes gently.
      for (let i = 0; i < stampNodes.length; i++) {
        stampNodes[i]!.beacon.rotation.y = seconds * 1.1 + i
        stampNodes[i]!.beacon.position.y = 2.18 + Math.sin(seconds * 2.2 + i) * .05
      }
      for (let i = 0; i < keepsakeNodes.length; i++) {
        const k = keepsakeNodes[i]!
        if (!k.group.visible) continue
        k.item.rotation.y = seconds * 1.6 + i
        k.item.position.y = .58 + Math.sin(seconds * 2.6 + i) * .1
      }

      // Night lanterns on the Botanical Garden pond.
      const showLanterns = night > .35 && Math.hypot(rider.x - botanicPond.x, rider.z - botanicPond.z) < 160
      lanternGroup.visible = showLanterns
      if (showLanterns) {
        for (const l of lanterns) {
          const a = l.a + seconds * .08
          const lx = botanicPond.x + Math.sin(a) * l.r * .85
          const lz = botanicPond.z + Math.cos(a) * l.r * .75
          l.g.position.set(lx, botanicPond.level + .04 + Math.sin(seconds * 1.8 + l.phase) * .02, lz)
          l.g.rotation.y = a
        }
      }

      // Soft night fireworks above Feria del Llano.
      const showFireworks = night > .45 && Math.hypot(rider.x - fair.x, rider.z - fair.z) < 380
      sparks.visible = showFireworks
      if (showFireworks) {
        const period = 4.4
        const cycle = Math.floor(seconds / period)
        const t = (seconds % period) / period
        const ox = fair.x + Math.sin(cycle * 2.7) * 16
        const oz = fair.z - 6 + Math.cos(cycle * 1.9) * 12
        const oy = fairBaseY + 26 + (cycle % 3) * 4.5
        if (t < .18) {
          // Rising rocket spark.
          const u = t / .18
          for (let i = 0; i < sparkCount; i++) {
            const s = i === 0 ? 1.1 : 0
            sparks.setMatrixAt(i, matrix.compose(pos.set(ox, fairBaseY + 6 + (oy - fairBaseY - 6) * u, oz), quat, scl.setScalar(s)))
          }
        } else {
          // Blooming burst fading softly downwards.
          const u = (t - .18) / .82
          const spread = 9.5 * (1 - (1 - u) ** 2.4)
          const drop = 4.8 * u * u
          const size = Math.max(0, (1 - u) * 1.35)
          for (let i = 0; i < sparkCount; i++) {
            const d = sparkDirs[i]!
            sparks.setMatrixAt(i, matrix.compose(pos.set(ox + d.x * spread, oy + d.y * spread - drop, oz + d.z * spread), quat, scl.setScalar(size)))
          }
        }
        sparks.instanceMatrix.needsUpdate = true
      }

      // Dawn hot-air balloons floating over the valley.
      const showBalloons = hour >= 5.5 && hour <= 10.5
      balloonGroup.visible = showBalloons
      if (showBalloons) {
        for (const b of dawnBalloons) {
          const drift = Math.sin(seconds * b.speed + b.phase) * 18
          const lift = Math.cos(seconds * b.speed * .7 + b.phase) * 4
          b.g.position.set(b.x + drift, b.baseH + lift, b.z + Math.cos(seconds * b.speed * .5 + b.phase) * 14)
          b.g.rotation.y = seconds * .12 + b.phase
        }
      }
    },
  }
}
