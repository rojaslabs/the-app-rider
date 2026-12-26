import {
  AdditiveBlending, BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PointLight, Quaternion, RingGeometry, Vector3,
} from 'three'
import type { Point, Terrain } from '../core/contracts'
import { island } from '../data/island'
import { ballMaterial, ballShape } from './balls'
import { beachFire, beachKiosk, beachTowers, roadworks, stalls } from './islandPlan'
import { cream, iron, quarter } from './stops/parts'

export const clockSpot = { x: 22, z: -341 } as const
export const clockFront = { x: 22, z: -335 } as const
export const fountainSpot = { x: -4, z: -213 } as const
export const marketSpot = { x: 100, z: -213 } as const
export const beachSpot = { x: 184, z: -250 } as const

const copper = '#277472', gold = '#efac39', rose = '#c44842'
const cloth = [rose, copper, gold, '#467898']
const garlandZs = [-231, -219, -207, -195] as const
const hidden = new Matrix4().makeScale(0, 0, 0)
const up = new Vector3(0, 1, 0)

export type IslandRider = Point & {
  yaw: number
  speed: number
  aloft?: boolean
  landed?: number
  skid?: number
}

export type IslandEvents = {
  carillon: boolean
  fountainSplash: number
  rustle: number
}

// Living details of Isla Brisa: animated clock tower + bell-ringer, interactive illuminated fountain,
// breeze-reactive market awnings & garlands, and coastal flags & evening bonfire at Playa Brisa.
export function createIslandLife(terrain: Pick<Terrain, 'height'>, software = false, random = Math.random) {
  const root = new Group()
  root.name = 'island-life'
  const paints = new Map<string, MeshLambertMaterial>()
  const paint = (color: string) => {
    if (!paints.has(color)) paints.set(color, new MeshLambertMaterial({ color, flatShading: true }))
    return paints.get(color)!
  }

  // ── 1. Torre del Reloj viva: 4 carátulas sincronizadas + balcón con autómata campanero ──
  const clockGroup = new Group()
  clockGroup.position.set(clockSpot.x, island.level, clockSpot.z)
  root.add(clockGroup)

  const minuteHands: Group[] = [], hourHands: Group[] = []
  const minuteGeo = new BoxGeometry(.18, 2.15, .08).translate(0, .82, 0)
  const hourGeo = new BoxGeometry(.26, 1.5, .08).translate(0, .54, 0)
  const capGeo = new CylinderGeometry(.24, .24, .12, 8).rotateX(quarter)
  for (let i = 0; i < 4; i++) {
    const face = new Group()
    face.rotation.y = i * quarter
    clockGroup.add(face)
    const minute = new Group()
    minute.position.set(0, 18, 5.52)
    minute.add(new Mesh(minuteGeo, paint(iron)))
    const hour = new Group()
    hour.position.set(0, 18, 5.58)
    hour.add(new Mesh(hourGeo, paint(iron)))
    const cap = new Mesh(capGeo, paint(gold))
    cap.position.set(0, 18, 5.63)
    face.add(minute, hour, cap)
    minuteHands.push(minute)
    hourHands.push(hour)
  }

  // Balcony alcove above "TORRE DEL RELOJ" (y = 8.45 local, front wall at z = 5.05).
  const balcony = new Group()
  balcony.position.set(0, 8.45, 5.2)
  clockGroup.add(balcony)

  // Hinged copper-and-gold doors flanking the alcove.
  const doorGeo = new BoxGeometry(.72, 1.9, .08)
  const leftDoor = new Group(), rightDoor = new Group()
  leftDoor.position.set(-.76, .95, .14)
  rightDoor.position.set(.76, .95, .14)
  const leftLeaf = new Mesh(doorGeo, paint(copper))
  leftLeaf.position.x = .36
  const rightLeaf = new Mesh(doorGeo, paint(copper))
  rightLeaf.position.x = -.36
  for (const leaf of [leftLeaf, rightLeaf]) {
    const trim = new Mesh(new BoxGeometry(.54, 1.62, .1), paint(gold))
    leaf.add(trim)
  }
  leftDoor.add(leftLeaf)
  rightDoor.add(rightLeaf)
  balcony.add(leftDoor, rightDoor)

  // Hanging golden bell on a curved iron bracket above the balcony.
  const bracket = new Mesh(new BoxGeometry(.1, .1, 1.05), paint(iron))
  bracket.position.set(0, 2.15, .52)
  balcony.add(bracket)
  const bellPivot = new Group()
  bellPivot.position.set(0, 2.08, .92)
  const bellCup = new Mesh(new ConeGeometry(.34, .44, 10), paint(gold))
  bellCup.position.y = -.24
  const bellRim = new Mesh(new CylinderGeometry(.34, .38, .08, 10), paint(gold))
  bellRim.position.y = -.44
  bellPivot.add(bellCup, bellRim)
  balcony.add(bellPivot)

  // Clockwork bell-ringer automaton (wooden/brass figure with mallet and waving hand).
  const keeper = new Group()
  keeper.position.set(0, .02, -.12)
  const plinth = new Mesh(new CylinderGeometry(.34, .38, .12, 8), paint('#5a3f2b'))
  plinth.position.y = .06
  const coat = new Mesh(new CylinderGeometry(.22, .32, .82, 8), paint(rose))
  coat.position.y = .53
  const sash = new Mesh(new CylinderGeometry(.24, .24, .12, 8), paint(gold))
  sash.position.y = .56
  const head = new Mesh(new IcosahedronGeometry(.22, 1), paint('#f3d2ad'))
  head.position.y = 1.12
  const hat = new Mesh(new ConeGeometry(.24, .32, 8), paint(copper))
  hat.position.y = 1.38
  keeper.add(plinth, coat, sash, head, hat)

  const rightArm = new Group()
  rightArm.position.set(-.28, .88, 0)
  const rightLimb = new Mesh(new BoxGeometry(.1, .46, .1), paint(rose))
  rightLimb.position.y = -.18
  const malletStick = new Mesh(new CylinderGeometry(.025, .025, .52, 6), paint('#6d4a34'))
  malletStick.position.set(0, -.38, .22)
  malletStick.rotation.x = Math.PI / 2.2
  const malletHead = new Mesh(new CylinderGeometry(.08, .08, .18, 8).rotateZ(quarter), paint(gold))
  malletHead.position.set(0, -.42, .46)
  rightArm.add(rightLimb, malletStick, malletHead)

  const leftArm = new Group()
  leftArm.position.set(.28, .88, 0)
  const leftLimb = new Mesh(new BoxGeometry(.1, .46, .1), paint(rose))
  leftLimb.position.y = -.18
  const leftHand = new Mesh(new IcosahedronGeometry(.07, 0), paint('#f3d2ad'))
  leftHand.position.y = -.42
  leftArm.add(leftLimb, leftHand)
  keeper.add(rightArm, leftArm)
  balcony.add(keeper)

  // ── 2. Fuente de la Plaza de los Tilos viva: chorros parabólicos, ondas e iluminación ──
  const fountainGroup = new Group()
  fountainGroup.position.set(fountainSpot.x, island.level, fountainSpot.z)
  root.add(fountainGroup)

  const arcs = [
    // Finial jets -> Tier 3 basin (y = 2.94, flat rim = 1.05)
    { r0: .08, r1: .72, y0: 4.24, y1: 2.94, lift: .62, streams: 8, beads: 5 },
    // Tier 3 flat rims (r = 1.24) -> Tier 2 basin (y = 1.84, flat rim = 2.24)
    { r0: 1.24, r1: 1.72, y0: 2.91, y1: 1.84, lift: .08, streams: 8, beads: 5 },
    // Tier 2 flat rims (r = 2.42) -> Tier 1 basin (y = 0.74, flat rim = 3.53)
    { r0: 2.42, r1: 3.05, y0: 1.81, y1: .74, lift: .08, streams: 8, beads: 5 },
  ] as const
  const streamCount = arcs.reduce((sum, a) => sum + a.streams * a.beads, 0)
  const waterMat = new MeshLambertMaterial({ color: '#c8f4fc', flatShading: true, transparent: true, opacity: .88, depthWrite: false })
  const streamsMesh = new InstancedMesh(new IcosahedronGeometry(1, 0), waterMat, streamCount)
  streamsMesh.frustumCulled = false
  for (let i = 0; i < streamCount; i++) streamsMesh.setMatrixAt(i, hidden)
  fountainGroup.add(streamsMesh)

  // Small landing splash ripples strictly inside the three octagonal basins (8 per tier = 24).
  const ringCount = 24
  const foamMat = new MeshBasicMaterial({ color: '#ecfbff', transparent: true, opacity: .55, depthWrite: false, side: DoubleSide })
  const foamMesh = new InstancedMesh(new RingGeometry(.72, 1, 14).rotateX(-quarter), foamMat, ringCount)
  foamMesh.frustumCulled = false
  for (let i = 0; i < ringCount; i++) foamMesh.setMatrixAt(i, hidden)
  fountainGroup.add(foamMesh)

  // Octagonal underwater illumination rings (match the 8-sided bowls, light up at night or in the rain).
  const glowMat = new MeshBasicMaterial({ color: '#7ef3ea', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
  const warmMat = new MeshBasicMaterial({ color: '#ffdf92', transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
  const glowRings: Mesh[] = []
  for (const { y, r } of [{ y: .752, r: 3.65 }, { y: 1.852, r: 2.28 }, { y: 2.952, r: 1.04 }]) {
    const outer = new Mesh(new RingGeometry(r * .56, r, 8).rotateX(-quarter), glowMat)
    outer.position.y = y
    const inner = new Mesh(new RingGeometry(r * .22, r * .58, 8).rotateX(-quarter), warmMat)
    inner.position.y = y + .004
    fountainGroup.add(outer, inner)
    glowRings.push(outer, inner)
  }
  const fountainLight = software ? undefined : new PointLight('#7bece3', 0, 19, 1.5)
  if (fountainLight) {
    fountainLight.position.set(0, 2.3, 0)
    fountainGroup.add(fountainLight)
  }

  // Interactive splashes when riding close or jumping near the fountain rim.
  const burstCount = 72
  const burstMesh = new InstancedMesh(new IcosahedronGeometry(1, 0), waterMat, burstCount)
  burstMesh.frustumCulled = false
  for (let i = 0; i < burstCount; i++) burstMesh.setMatrixAt(i, hidden)
  fountainGroup.add(burstMesh)
  const bursts = Array.from({ length: burstCount }, () => ({ p: new Vector3(), v: new Vector3(), size: 0 }))
  let nextBurst = 0, splashCooldown = 0

  // ── 3. Mercado de los Colores + Playa Brisa: toldos, banderines, banderas y fogata ──
  type Swaying = { group: Group, x: number, z: number, basePitch: number, phase: number, gust: number, vel: number, reach: number, scale: number }
  const awnings: Swaying[] = []
  const stripeGeo = new BoxGeometry(.5, .06, 2.1)
  const valanceGeo = new BoxGeometry(.5, .28, .05)

  stalls.forEach((o, i) => {
    const colour = cloth[i % 4]!
    const pivot = new Group()
    pivot.position.set(o.x, island.level + 2.52, o.z)
    pivot.rotation.y = o.yaw
    const canopy = new Group()
    canopy.position.set(0, 0, -.75) // hinge along back bar
    pivot.add(canopy)
    for (let k = 0; k < 6; k++) {
      const mat = paint(k % 2 ? cream : colour)
      const strip = new Mesh(stripeGeo, mat)
      strip.position.set(-1.25 + k * .5, -.05, .82)
      strip.castShadow = true
      const flap = new Mesh(valanceGeo, mat)
      flap.position.set(-1.25 + k * .5, -.2, 1.85)
      canopy.add(strip, flap)
    }
    root.add(pivot)
    awnings.push({ group: canopy, x: o.x, z: o.z, basePitch: .2, phase: i * 1.17, gust: 0, vel: 0, reach: 6.5, scale: 1 })
  })

  // Chiringuito coastal awning at Playa Brisa.
  {
    const pivot = new Group()
    pivot.position.set(beachKiosk.x, island.level + 3.25, beachKiosk.z)
    pivot.rotation.y = beachKiosk.yaw
    const canopy = new Group()
    canopy.position.set(0, 0, -1.8)
    pivot.add(canopy)
    const barStrip = new BoxGeometry(.82, .08, 4.7)
    const barFlap = new BoxGeometry(.82, .34, .06)
    for (let k = -3; k <= 3; k++) {
      const mat = paint(k % 2 ? cream : '#2e8788')
      const strip = new Mesh(barStrip, mat)
      strip.position.set(k * .82, .02, 2.05)
      strip.castShadow = true
      const flap = new Mesh(barFlap, mat)
      flap.position.set(k * .82, -.16, 4.38)
      canopy.add(strip, flap)
    }
    root.add(pivot)
    awnings.push({ group: canopy, x: beachKiosk.x, z: beachKiosk.z, basePitch: .14, phase: .8, gust: 0, vel: 0, reach: 8.5, scale: .75 })
  }

  // 4 Overhead market garlands that swing when riders pass underneath.
  const garlands: { group: Group, z: number, phase: number, swing: number, vel: number, pennants: Mesh[] }[] = []
  const ropeGeo = new BoxGeometry(10, .045, .05)
  const pennantGeo = new ConeGeometry(.26, .56, 3).rotateX(Math.PI)
  garlandZs.forEach((z, idx) => {
    const group = new Group()
    group.position.set(marketSpot.x, island.level + 4.64, z)
    group.add(new Mesh(ropeGeo, paint(iron)))
    const pennants: Mesh[] = []
    for (let i = -6; i <= 6; i++) {
      const sag = .26 * (1 - (i / 6) ** 2)
      const mesh = new Mesh(pennantGeo, paint(cloth[(i + 6 + idx) % 4]!))
      mesh.position.set(i * .75, -.28 - sag, 0)
      mesh.scale.z = .2
      group.add(mesh)
      pennants.push(mesh)
    }
    root.add(group)
    garlands.push({ group, z, phase: idx * 1.4, swing: 0, vel: 0, pennants })
  })

  // Lifeguard tower beach flags fluttering in the ocean breeze.
  const flags: { segments: Mesh[], phase: number }[] = []
  const flagSegGeo = new BoxGeometry(.32, .56, .035)
  beachTowers.forEach((t, idx) => {
    const base = new Group()
    const y = terrain.height(t)
    base.position.set(t.x, y + 5.45, t.z)
    base.add(new Mesh(new CylinderGeometry(.035, .035, 1.5, 6), paint(cream)))
    const segments: Mesh[] = []
    for (let s = 0; s < 4; s++) {
      const seg = new Mesh(flagSegGeo, paint(s < 2 ? '#e0a33c' : '#2e8788'))
      seg.position.set(.18 + s * .3, .45, 0)
      base.add(seg)
      segments.push(seg)
    }
    root.add(base)
    flags.push({ segments, phase: idx * 2.1 })
  })

  // Playa Brisa evening bonfire flames.
  const fireGroup = new Group()
  fireGroup.position.set(beachFire.x, terrain.height(beachFire) + .14, beachFire.z)
  const fireFlames = (['#ff7a2c', '#ffb23c', '#ffe08a'] as const).map((color, i) => {
    const cone = new Mesh(new ConeGeometry(.32 - i * .08, 1.0 - i * .18, 6).translate(0, .48 - i * .08, 0), new MeshBasicMaterial({ color }))
    fireGroup.add(cone)
    return cone
  })
  const fireLight = software ? undefined : new PointLight('#ff9240', 0, 18, 1.5)
  if (fireLight) {
    fireLight.position.set(0, 1.1, 0)
    fireGroup.add(fireLight)
  }
  root.add(fireGroup)

  // Blinking amber warning beacons mounted on the Isla Brisa roadworks barricades.
  const beaconMat = new MeshBasicMaterial({ color: '#ffae24' })
  const beaconGeo = new CylinderGeometry(.085, .095, .16, 8)
  const beacons: { mesh: Mesh, phase: number }[] = []
  roadworks.forEach((site, idx) => {
    for (const dx of [-3.15, 3.15]) {
      const lamp = new Mesh(beaconGeo, beaconMat)
      lamp.position.set(site.x + dx, island.level + 1.0, site.z)
      root.add(lamp)
      beacons.push({ mesh: lamp, phase: idx * .9 + (dx > 0 ? 1.5 : 0) })
    }
  })

  // ── 4. Pelotas de vóley animadas en ambas canchas de Playa Brisa (sincronizadas con los jugadores) ──
  const volleyMat = ballMaterial('volley'), volleyGeo = ballShape('volley')
  const rallies = [
    { a: { x: 191.2, z: -265 }, b: { x: 200.8, z: -264 } },
    { a: { x: 186.2, z: -215 }, b: { x: 197.8, z: -214 } },
  ].map(({ a, b }) => {
    const mesh = new Mesh(volleyGeo, volleyMat)
    mesh.castShadow = true
    mesh.frustumCulled = false
    root.add(mesh)
    return { a, b, ya: terrain.height(a) + 1.92, yb: terrain.height(b) + 1.92, mesh }
  })

  // ── 5. Vapor translúcido suave subiendo de las pozas termales y del cráter de Termas y Volcán ──
  const steamVents = [
    { x: -186.5, z: 859.5, base: .65, r: 1.5, rise: 2.6, size: .42, count: 4 },
    { x: -192.5, z: 865.5, base: .65, r: 1.8, rise: 2.9, size: .48, count: 5 },
    { x: -186.5, z: 871.5, base: .65, r: 1.4, rise: 2.5, size: .40, count: 4 },
    { x: -198, z: 875, base: 7.2, r: .9, rise: 5.4, size: .78, count: 7 },
  ].map(v => ({ ...v, y: terrain.height(v) + v.base }))
  const steamTotal = steamVents.reduce((s, v) => s + v.count, 0)
  const steamMat = new MeshBasicMaterial({ color: '#eef8fa', transparent: true, opacity: .34, depthWrite: false })
  const steamMesh = new InstancedMesh(new IcosahedronGeometry(1, 1), steamMat, steamTotal)
  steamMesh.frustumCulled = false
  for (let i = 0; i < steamTotal; i++) steamMesh.setMatrixAt(i, hidden)
  root.add(steamMesh)

  // State
  let showAge = Infinity, previousHour: number | undefined, rustleCooldown = 0, dropVisibility = 1
  const matrix = new Matrix4(), spin = new Quaternion(), pos = new Vector3(), scale = new Vector3(), dir = new Vector3()
  const smooth = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c) }

  function triggerAutomaton() { showAge = 0 }

  function update(dt: number, seconds: number, rider: IslandRider, hour: number, night: number, rain: number, bell = false, eye?: Point): IslandEvents {
    let carillon = false, fountainSplash = 0, rustle = 0
    const pace = Math.abs(rider.speed)

    // ── Clock hands synced to in-game hour ──
    const minuteAngle = (hour % 1) * Math.PI * 2
    const hourAngle = ((hour % 12) / 12) * Math.PI * 2
    for (let i = 0; i < 4; i++) {
      minuteHands[i]!.rotation.z = -minuteAngle
      hourHands[i]!.rotation.z = -hourAngle
    }

    // Hourly automaton appearance when time advances naturally.
    const hourStep = previousHour === undefined ? 0 : hour - previousHour
    const rolledOver = previousHour !== undefined && (
      (hourStep > 0 && hourStep < .3 && Math.floor(hour) > Math.floor(previousHour))
      || (previousHour > 23.7 && hour < .3)
    )
    previousHour = hour
    if (rolledOver && showAge > 4.5) triggerAutomaton()

    // Bike bell in front of the Clock Tower triggers the carillon + automaton.
    const clockDist = Math.hypot(rider.x - clockFront.x, rider.z - clockFront.z)
    if (bell && clockDist < 36 && showAge > 2.2) {
      triggerAutomaton()
      carillon = true
    }

    if (showAge < 4.7) showAge += dt
    const open = showAge < 4.6
      ? Math.min(smooth(showAge / .5), smooth((4.6 - showAge) / .75))
      : 0
    leftDoor.rotation.y = -open * 1.45
    rightDoor.rotation.y = open * 1.45
    keeper.position.z = -.12 + open * .64
    keeper.visible = open > .02
    if (open > .2) {
      const act = Math.max(0, Math.min(3, showAge - .55))
      const strike = Math.sin(act * Math.PI * 3.2) ** 2 * Math.sin(Math.min(1, act / 3) * Math.PI)
      rightArm.rotation.x = -.6 - strike * 1.35
      leftArm.rotation.z = .08
      bellPivot.rotation.x = .26 * Math.sin(act * Math.PI * 3.2) * Math.sin(Math.min(1, act / 3) * Math.PI)
    } else {
      rightArm.rotation.x = 0
      leftArm.rotation.z = 0
      bellPivot.rotation.x = 0
    }

    // ── Fountain jets, foam, illumination & interactive splashes ──
    const fDist = Math.hypot(rider.x - fountainSpot.x, rider.z - fountainSpot.z)
    const glow = Math.max(night, rain * .85)
    const pulse = .86 + .14 * Math.sin(seconds * 3.1)
    glowMat.opacity = glow * .52 * pulse
    warmMat.opacity = glow * .42 * pulse
    for (const r of glowRings) r.visible = glow > .02
    if (fountainLight) {
      fountainLight.visible = glow > .02 && fDist < 55
      fountainLight.intensity = fountainLight.visible ? 26 * glow * pulse : 0
    }

    // Fade fountain droplets out cleanly when the camera is very close or looking right through the fountain.
    let fountainBlocked = fDist < 5.2
    if (eye && !fountainBlocked) {
      const camDist = Math.hypot(eye.x - fountainSpot.x, eye.z - fountainSpot.z)
      const dx = rider.x - eye.x, dz = rider.z - eye.z, lenSq = dx * dx + dz * dz
      const t = lenSq > 1e-4 ? Math.max(0, Math.min(1, ((fountainSpot.x - eye.x) * dx + (fountainSpot.z - eye.z) * dz) / lenSq)) : 0
      const segDist = Math.hypot(eye.x + dx * t - fountainSpot.x, eye.z + dz * t - fountainSpot.z)
      fountainBlocked = camDist < 5.8 || (t > 0 && t < 1 && segDist < 4.2)
    }
    const dropGoal = fountainBlocked ? 0 : 1
    dropVisibility += (dropGoal - dropVisibility) * (dt > 0 ? 1 - Math.exp(-10 * dt) : 1)
    if (Math.abs(dropGoal - dropVisibility) < .01) dropVisibility = dropGoal
    waterMat.opacity = .88 * dropVisibility
    foamMat.opacity = .55 * dropVisibility

    const fountainVisible = fDist < 120 && dropVisibility > .03
    streamsMesh.visible = foamMesh.visible = burstMesh.visible = fountainVisible
    if (fountainVisible) {
      let idx = 0, ringIdx = 0
      for (const arc of arcs) {
        const drop = arc.y0 - arc.y1
        for (let s = 0; s < arc.streams; s++) {
          const a = (s + .5) * Math.PI * 2 / arc.streams
          const sx = Math.sin(a), cz = Math.cos(a)
          for (let b = 0; b < arc.beads; b++) {
            const t = (seconds * 1.55 + b / arc.beads + (s % 2) * .17) % 1
            const r = arc.r0 + (arc.r1 - arc.r0) * t
            const y = arc.y0 + arc.lift * t - (drop + arc.lift) * t * t
            const dr = arc.r1 - arc.r0, dy = arc.lift - 2 * (drop + arc.lift) * t
            dir.set(sx * dr, dy, cz * dr).normalize()
            spin.setFromUnitVectors(up, dir)
            const size = .038 + .018 * Math.sin(t * Math.PI)
            pos.set(sx * r, y, cz * r)
            streamsMesh.setMatrixAt(idx++, matrix.compose(pos, spin, scale.set(size, size * (2.3 + 1.2 * t), size)))
          }
          // Expanding splash ripple right where this cascade meets the water below.
          const rt = (seconds * 1.15 + s * .29 + ringIdx * .13) % 1
          const rr = .08 + .22 * rt
          pos.set(sx * arc.r1, arc.y1 + .016, cz * arc.r1)
          foamMesh.setMatrixAt(ringIdx++, matrix.compose(pos, spin.identity(), scale.set(rr, 1, rr)))
        }
      }
      streamsMesh.instanceMatrix.needsUpdate = true
      foamMesh.instanceMatrix.needsUpdate = true
    }

    // Subtle splash only when landing a hop or skidding right beside the stone rim, rate-limited by cooldown.
    splashCooldown = Math.max(0, splashCooldown - dt)
    const rimDist = Math.abs(fDist - 4.4)
    const hopping = !!rider.landed && fDist < 5.4
    const skidding = (rider.skid ?? 0) > .45 && fDist < 5.2
    if ((hopping || skidding) && rimDist < 1.1 && splashCooldown <= 0) {
      const intensity = Math.min(1, Math.max(hopping ? .65 : 0, (rider.skid ?? 0) * .75))
      const angle = Math.atan2(rider.x - fountainSpot.x, rider.z - fountainSpot.z)
      const count = Math.round((hopping ? 8 : 5) * intensity)
      for (let k = 0; k < count; k++) {
        const bead = bursts[nextBurst++ % burstCount]!
        const spread = angle + (random() - .5) * .4
        bead.p.set(Math.sin(spread) * 3.45, .78 + random() * .14, Math.cos(spread) * 3.45)
        const out = (.5 + 1.1 * random()) * (.5 + .5 * intensity)
        bead.v.set(Math.sin(spread) * out, (1.0 + 1.4 * random()) * (.55 + .45 * intensity), Math.cos(spread) * out)
        bead.size = .018 + .016 * random()
      }
      fountainSplash = Math.max(.3, intensity)
      splashCooldown = .65
    }
    let burstDirty = false
    for (let i = 0; i < burstCount; i++) {
      const bead = bursts[i]!
      if (!bead.size) continue
      burstDirty = true
      bead.v.y -= 9.81 * dt
      bead.p.addScaledVector(bead.v, dt)
      if (bead.p.y < .08 && bead.v.y < 0) {
        bead.size = 0
        burstMesh.setMatrixAt(i, hidden)
        continue
      }
      const speed = bead.v.length()
      spin.setFromUnitVectors(up, dir.copy(bead.v).divideScalar(speed || 1))
      burstMesh.setMatrixAt(i, matrix.compose(bead.p, spin, scale.set(bead.size, bead.size * (1 + .35 * speed), bead.size)))
    }
    if (burstDirty) burstMesh.instanceMatrix.needsUpdate = true

    // ── Market stall awnings, Chiringuito roof & overhead garlands ──
    rustleCooldown = Math.max(0, rustleCooldown - dt)
    const breeze = 1 + .45 * rain
    let strongestGust = 0
    for (const o of awnings) {
      const dist = Math.hypot(rider.x - o.x, rider.z - o.z)
      if (dist < o.reach && pace > 1.5) {
        const push = (1 - dist / o.reach) * Math.min(1, pace / 8) * o.scale
        o.vel += push * 2.8 * dt
        strongestGust = Math.max(strongestGust, push)
      }
      o.vel += (-18 * o.gust - 4.2 * o.vel) * dt
      o.gust = Math.max(-.22, Math.min(.26, o.gust + o.vel * dt))
      const sway = .028 * breeze * Math.sin(seconds * 2.1 + o.phase)
      o.group.rotation.x = o.basePitch + sway - o.gust
    }
    for (const g of garlands) {
      const dz = rider.z - g.z, dx = Math.abs(rider.x - marketSpot.x)
      if (dx < 6.5 && Math.abs(dz) < 4.5 && pace > 1.5) {
        const wake = (1 - Math.abs(dz) / 4.5) * Math.min(1, pace / 8)
        const heading = -Math.cos(rider.yaw) * Math.sign(rider.speed || 1)
        g.vel += heading * wake * 6.5 * dt
        strongestGust = Math.max(strongestGust, wake)
      }
      g.vel += (-14 * g.swing - 2.6 * g.vel) * dt
      g.swing = Math.max(-.55, Math.min(.55, g.swing + g.vel * dt))
      g.group.rotation.x = g.swing + .07 * breeze * Math.sin(seconds * 1.9 + g.phase)
      g.pennants.forEach((p, k) => {
        p.rotation.x = .12 * breeze * Math.sin(seconds * 4.2 + g.phase + k * .5) + g.swing * .6
      })
    }
    if (strongestGust > .35 && rustleCooldown <= 0) {
      rustle = strongestGust * 4
      rustleCooldown = .42
    }

    // ── Playa Brisa lifeguard flags & evening beach bonfire ──
    for (const f of flags) {
      f.segments.forEach((seg, s) => {
        const wave = Math.sin(seconds * 5.2 - s * .95 + f.phase)
        seg.position.z = wave * (.03 + s * .038) * breeze
        seg.rotation.y = wave * .22 * breeze
      })
    }
    const lit = night > .05
    fireGroup.visible = lit
    if (lit) {
      const ember = Math.min(1, (night - .05) / .25)
      fireFlames.forEach((cone, i) => {
        const flicker = .82 + .26 * Math.sin(seconds * (12 + i * 4.3)) * Math.sin(seconds * 7.5 + i)
        cone.scale.set(ember, ember * flicker, ember)
      })
      if (fireLight) {
        const fireDist = Math.hypot(rider.x - beachFire.x, rider.z - beachFire.z)
        fireLight.visible = fireDist < 60
        fireLight.intensity = fireLight.visible ? (24 + 4 * Math.sin(seconds * 14)) * ember : 0
      }
    }
    for (const b of beacons) b.mesh.visible = Math.sin(seconds * 5.2 + b.phase) > -.15

    // ── Playa Brisa volleyball rallies (2.8 s round-trip synced with the players' jumps) ──
    const daytime = hour > 7.5 && hour < 20.5
    const rallyPhase = ((seconds % 2.8) + 2.8) % 2.8 / 2.8
    const goingEast = rallyPhase < .5
    const u = goingEast ? rallyPhase * 2 : (rallyPhase - .5) * 2
    const arc = 4 * u * (1 - u) * 2.25
    for (const r of rallies) {
      const dist = Math.hypot(rider.x - (r.a.x + r.b.x) / 2, rider.z - (r.a.z + r.b.z) / 2)
      r.mesh.visible = daytime && dist < 110
      if (!r.mesh.visible) continue
      const from = goingEast ? r.a : r.b, to = goingEast ? r.b : r.a
      const yFrom = goingEast ? r.ya : r.yb, yTo = goingEast ? r.yb : r.ya
      r.mesh.position.set(from.x + (to.x - from.x) * u, yFrom + (yTo - yFrom) * u + arc, from.z + (to.z - from.z) * u)
      r.mesh.rotation.set(seconds * 4.5, seconds * 2.2, goingEast ? -seconds * 3.8 : seconds * 3.8)
    }

    // ── Soft rising steam wisps at Reserva de Termas y Volcán ──
    const termasDist = Math.hypot(rider.x + 190, rider.z - 865)
    steamMesh.visible = termasDist < 160
    if (steamMesh.visible) {
      let idx = 0
      for (let vi = 0; vi < steamVents.length; vi++) {
        const v = steamVents[vi]!
        for (let k = 0; k < v.count; k++) {
          const p = (seconds * .24 + k / v.count + vi * .19) % 1
          const angle = k * 2.1 + vi + p * 1.4
          const rad = v.r * (.25 + .55 * p)
          const s = v.size * (.45 + 1.15 * Math.sin(p * Math.PI))
          pos.set(v.x + Math.sin(angle) * rad, v.y + p * v.rise, v.z + Math.cos(angle) * rad)
          steamMesh.setMatrixAt(idx++, matrix.compose(pos, spin.identity(), scale.set(s * 1.15, s * .72, s * 1.15)))
        }
      }
      steamMesh.instanceMatrix.needsUpdate = true
    }

    return { carillon, fountainSplash, rustle }
  }

  update(0, 0, { x: 1e6, z: 0, yaw: 0, speed: 0 }, 10, 0, 0, false)
  return {
    root,
    update,
    // Inspection helpers for unit tests.
    get state() {
      return {
        minuteZ: minuteHands[0]!.rotation.z,
        hourZ: hourHands[0]!.rotation.z,
        automatonOut: keeper.visible,
        doorOpen: Math.abs(leftDoor.rotation.y),
        fountainGlow: glowMat.opacity,
        fountainDrops: waterMat.opacity,
        bonfireLit: fireGroup.visible,
        awningPitch: awnings[0]!.group.rotation.x,
        garlandSwing: garlands[0]!.group.rotation.x,
        volleyY: rallies[0]!.mesh.position.y,
        volleyVisible: rallies[0]!.mesh.visible,
      }
    },
  }
}
