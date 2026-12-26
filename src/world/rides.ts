import {
  BoxGeometry, CanvasTexture, Color, DoubleSide, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry,
  Quaternion, SphereGeometry, SRGBColorSpace, Vector3, type BufferGeometry, type Object3D,
} from 'three'
import type { Point } from '../core/contracts'
import { lampGlow } from './materials'
import { groundHeight } from './relief'
import { sketch, type Sketch } from './sketch'
import { airfield, balloons, carousel, screen, swings, wheel } from './stops/plain'
import { pinwheels } from './stops/south'
import { mine, observatory } from './stops/wild'

const cream = '#f6ead0', iron = '#434b50', party = ['#d9574a', '#e0a33c', '#2f8f9a', '#7a5ca0', '#5a9a5c', '#e58aa8']

// Whatever moves on its own in the open country. Everything rigid is one mesh with painted corners.
export function createRides() {
  const root = new Group(), paint = new MeshLambertMaterial({ vertexColors: true, flatShading: true }), glow = lampGlow()
  root.name = 'rides'
  const shape = (make: (draw: Sketch) => void) => { const draw = sketch(); make(draw); return draw.geometry() }
  const solid = (geometry: BufferGeometry, parent: Object3D, shadow = true) => {
    const mesh = new Mesh(geometry, paint)
    mesh.castShadow = shadow
    parent.add(mesh)
    return mesh
  }
  const stand = ({ x, z }: Point, y: number, yaw = 0) => {
    const group = new Group()
    group.position.set(x, groundHeight({ x, z }) + y, z)
    group.rotation.y = yaw
    root.add(group)
    return group
  }
  const matrix = new Matrix4(), at = new Vector3(), turn = new Quaternion(), euler = new Euler(), one = new Vector3(1, 1, 1)
  const instances = (geometry: BufferGeometry, material: MeshLambertMaterial, count: number, parent: Object3D, colour: (i: number) => string) => {
    const mesh = new InstancedMesh(geometry, material, count)
    for (let i = 0; i < count; i++) mesh.setColorAt(i, new Color(colour(i)))
    mesh.frustumCulled = false
    parent.add(mesh)
    return mesh
  }

  // Ferris wheel: the rim turns, the cabins hang from it.
  const cabins = 12, { radius } = wheel
  const big = stand(wheel, wheel.hub), rim = new Group(), spot = (i: number, n: number, r: number) => [r * Math.sin(i / n * Math.PI * 2), r * Math.cos(i / n * Math.PI * 2)] as const
  big.add(rim)
  solid(shape(draw => {
    for (const z of [-1.15, 1.15]) {
      for (let i = 0; i < 24; i++) for (const r of [radius, radius * .82]) {
        const [ax, ay] = spot(i, 24, r), [bx, by] = spot(i + 1, 24, r)
        draw.rod([ax, ay, z], [bx, by, z], r === radius ? .2 : .13, r === radius ? '#b43f57' : cream)
      }
      for (let i = 0; i < cabins; i++) { const [x, y] = spot(i, cabins, radius); draw.rod([0, 0, z], [x, y, z], .13, i % 2 ? cream : '#e0a33c') }
    }
    for (let i = 0; i < cabins; i++) { const [x, y] = spot(i, cabins, radius); draw.rod([x, y, -1.15], [x, y, 1.15], .16, iron) }
    draw.rod([0, 0, -2], [0, 0, 2], .9, '#e0a33c')
  }), rim)
  const bulbs = instances(new BoxGeometry(.24, .24, .16), glow, 96, rim, i => ['#ffc75a', '#ff8a5a', '#8fd6c2', '#f3a0c8'][i % 4]!)
  for (let i = 0; i < 96; i++) {
    const [x, y] = i < 48 ? spot(i, 48, radius) : spot(Math.floor((i - 48) / 4), cabins, radius * (.2 + .19 * (i % 4)))
    bulbs.setMatrixAt(i, matrix.makeTranslation(x, y, 1.32))
  }
  const cabin = shape(draw => {
    draw.box(0, -1.75, 0, 1.5, .8, 1.5, 0, '#ffffff')
    for (const x of [-.68, .68]) for (const z of [-.68, .68]) draw.box(x, -1, z, .09, .9, .09, 0, cream)
    draw.cone(0, -.62, 0, 1.15, .6, Math.PI / 4, '#ffffff', 4)
    draw.rod([0, -.3, -1], [0, -.3, 1], .1, iron)
    draw.rod([0, -.4, 0], [0, 0, 0], .1, iron)
  })
  const gondolas = instances(cabin, paint, cabins, big, i => party[i % party.length]!)
  gondolas.castShadow = true
  // Seated passengers enjoying the Ferris wheel in 8 of the 12 cabins.
  const riderFig = shape(draw => {
    draw.box(0, .28, 0, .34, .44, .22, 0, '#ffffff')
    draw.box(0, .64, .02, .24, .24, .24, 0, '#e8b896')
    draw.box(0, .74, .01, .26, .1, .26, 0, '#3a261d')
    for (const sx of [-.21, .21]) draw.box(sx, .28, .12, .1, .32, .12, 0, '#ffffff')
  })
  const wheelSeats = [0, 1, 3, 4, 6, 7, 9, 10] as const
  const wheelRiders = instances(riderFig, paint, wheelSeats.length * 2, big, i => party[(i * 2 + 1) % party.length]!)

  // Carousel: horses go up and down under a striped top, with riders mounted on 6 of the 8 horses.
  const merry = stand(carousel, .42)
  const spin = new Group()
  merry.add(spin)
  solid(shape(draw => {
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, b = a + Math.PI / 8, r = 3.95
      draw.add([0, 4.9, 0, r * Math.sin(a), 3.3, r * Math.cos(a), r * Math.sin(b), 3.3, r * Math.cos(b)], [0, 1, 2], i % 2 ? '#d9574a' : cream)
      draw.add([r * Math.sin(a), 3.3, r * Math.cos(a), r * Math.sin(b), 3.3, r * Math.cos(b), r * Math.sin(a), 2.95, r * Math.cos(a), r * Math.sin(b), 2.95, r * Math.cos(b)], [0, 2, 3, 0, 3, 1], i % 2 ? '#e0a33c' : '#7a5ca0')
      draw.add([0, .05, 0, r * .96 * Math.sin(a), .05, r * .96 * Math.cos(a), r * .96 * Math.sin(b), .05, r * .96 * Math.cos(b)], [0, 1, 2], i % 2 ? '#c49a5a' : '#a87c50')
    }
    for (let i = 0; i < 6; i++) draw.box(0, 1.65, 0, 1.1, 3.3, .64, i * Math.PI / 3, i % 2 ? '#8fd6c2' : cream)
    for (let i = 0; i < 8; i++) { const [x, z] = spot(i, 8, 2.75); draw.rod([x, 0, z], [x, 3.4, z], .07, '#e8c25a') }
  }), spin)
  const horse = shape(draw => {
    draw.box(0, 0, 0, .34, .42, 1, 0, '#ffffff')
    draw.rod([0, .1, .4], [0, .62, .68], .26, '#ffffff')
    draw.box(0, .68, .82, .2, .24, .44, 0, '#ffffff')
    for (const x of [-.11, .11]) { draw.rod([x, -.15, .38], [x, -.62, .62], .1, '#ffffff'); draw.rod([x, -.15, -.4], [x, -.62, -.62], .1, '#ffffff') }
    draw.rod([0, .1, -.48], [0, -.3, -.74], .12, iron)
    draw.box(0, .24, -.04, .38, .1, .4, 0, '#b43f57')
    draw.rod([0, .74, .5], [0, .2, .3], .1, iron)
  })
  const horses = instances(horse, paint, 8, spin, i => ['#f6ead0', '#c9a27a', '#8a6a5a', '#e9e4d6'][i % 4]!)
  const horseSeats = [0, 1, 2, 4, 5, 6] as const
  const carouselRiders = instances(riderFig, paint, horseSeats.length, spin, i => party[(i + 2) % party.length]!)

  // Chair swings (Sillas Voladoras) in the expanded northeast wing of the fairground, with 6 flying riders.
  const flyer = stand(swings, .42)
  const swingTop = new Group()
  swingTop.position.y = 5.4
  flyer.add(swingTop)
  solid(shape(draw => {
    for (let i = 0; i < 8; i++) draw.box(0, 2.7, 0, 1.35, 5.4, .55, i * Math.PI / 4, i % 2 ? '#e0a33c' : cream)
  }), flyer)
  solid(shape(draw => {
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, b = a + Math.PI / 8, r = 3.6
      draw.add([0, 1.65, 0, r * Math.sin(a), .15, r * Math.cos(a), r * Math.sin(b), .15, r * Math.cos(b)], [0, 1, 2], i % 2 ? '#2f8f9a' : cream)
      draw.add([r * Math.sin(a), .15, r * Math.cos(a), r * Math.sin(b), .15, r * Math.cos(b), r * Math.sin(a), -.2, r * Math.cos(a), r * Math.sin(b), -.2, r * Math.cos(b)], [0, 2, 3, 0, 3, 1], i % 2 ? '#d9574a' : '#e0a33c')
    }
  }), swingTop)
  const swingBulbs = instances(new BoxGeometry(.18, .18, .18), glow, 16, swingTop, i => ['#ffc75a', '#ff8a5a', '#8fd6c2', '#f3a0c8'][i % 4]!)
  for (let i = 0; i < 16; i++) {
    const [x, z] = spot(i, 16, 3.65)
    swingBulbs.setMatrixAt(i, matrix.makeTranslation(x, 0, z))
  }
  const chair = shape(draw => {
    draw.rod([-.22, 0, 0], [-.22, -3.1, 0], .03, iron)
    draw.rod([.22, 0, 0], [.22, -3.1, 0], .03, iron)
    draw.box(0, -3.15, 0, .58, .08, .54, 0, '#ffffff')
    draw.box(0, -2.85, -.24, .58, .54, .08, 0, '#ffffff')
  })
  const chairs = instances(chair, paint, 8, swingTop, i => party[i % party.length]!)
  chairs.castShadow = true
  const swingSeats = [0, 1, 2, 4, 5, 7] as const
  const swingRiders = instances(riderFig, paint, swingSeats.length, swingTop, i => party[(i + 3) % party.length]!)

  // The dome follows the stars, with its slit half open.
  const dome = stand(observatory, observatory.wall + .1)
  const shell = new Mesh(new SphereGeometry(observatory.r + .1, 22, 8, .26, Math.PI * 2 - .52, 0, Math.PI / 2), new MeshLambertMaterial({ color: '#dfe5e8', flatShading: true, side: DoubleSide }))
  shell.castShadow = true
  dome.add(shell)
  solid(shape(draw => {
    draw.rod([0, .2, 0], [-2.2, 2.6, 0], 1.1, '#3a4a6a')
    draw.rod([-2.2, 2.6, 0], [-3.3, 3.8, 0], .9, '#c79a45')
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const p = (k: number): [number, number, number] => { const a = k / 6 * Math.PI / 2, r = observatory.r + .16; return [-r * Math.cos(a) * Math.cos(.26), r * Math.sin(a), side * r * Math.cos(a) * Math.sin(.26)] }
      draw.rod(p(i), p(i + 1), .2, '#8f9aa6')
    }
  }), dome)

  // Winding wheel over the mine.
  const winch = stand(mine, mine.hub + 1.2)
  solid(shape(draw => {
    for (let i = 0; i < 16; i++) { const [ax, ay] = spot(i, 16, 1.25), [bx, by] = spot(i + 1, 16, 1.25); draw.rod([ax, ay, 0], [bx, by, 0], .18, '#8a4f35') }
    for (let i = 0; i < 6; i++) { const [x, y] = spot(i, 6, 1.25); draw.rod([0, 0, 0], [x, y, 0], .1, iron) }
    draw.rod([0, 0, -.7], [0, 0, 0.7], .22, iron)
  }), winch)

  // Pinwheels, each with its own idea of how fast the wind blows.
  const vane = shape(draw => {
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, b = a + .62
      draw.add([0, 0, .05, Math.sin(a), Math.cos(a), 0, .92 * Math.sin(b), .92 * Math.cos(b), .26], [0, 1, 2, 0, 2, 1], i % 2 ? '#ffffff' : '#f6ead0')
    }
    draw.box(0, 0, .08, .2, .2, .2, 0, '#e8c25a')
  })
  const vanes = instances(vane, paint, pinwheels.length, root, i => party[i % party.length]!)
  vanes.castShadow = true
  const mills = pinwheels.map((o, i) => ({ ...o, y: groundHeight(o) + o.h, angle: i, pace: 1.3 + .45 * (i * 7 % 4) }))

  // A balloon on its ropes, eager to leave.
  const tethered = stand(balloons, 0)
  solid(shape(draw => {
    const tall = 5.6, gores = 14, rings = 9
    const p = (i: number, j: number) => {
      const a = i / gores * Math.PI * 2, t = j / rings, r = t < .62 ? Math.sin(t / .62 * Math.PI / 2) ** .8 * tall : tall * (1 - ((t - .62) / .38) ** 1.35 * .84)
      return [r * Math.sin(a), 16.6 - 12.4 * t, r * Math.cos(a)] as const
    }
    for (let i = 0; i < gores; i++) for (let j = 0; j < rings; j++)
      draw.add([...p(i, j), ...p(i + 1, j), ...p(i, j + 1), ...p(i + 1, j + 1)], [0, 2, 3, 0, 3, 1], j === 5 ? cream : i % 2 ? '#d9573c' : '#f0a83c')
    for (const x of [-.7, .7]) for (const z of [-.7, .7]) draw.rod([x, 1.5, z], [x * 1.3, 4.3, z * 1.3], .06, iron)
    draw.box(0, 1, 0, 1.6, 1.15, 1.6, 0, '#8a5a33')
    draw.box(0, 1.6, 0, 1.75, .14, 1.75, 0, '#5f4030')
    for (const [x, z] of [[-4, 3], [4, 3], [0, -5]] as const) draw.rod([0, 1.2, 0], [x, .1, z], .05, cream)
  }), tethered)

  // The little plane never lands: it goes round the plain and back over the runway.
  const plane = new Group(), blades = new Group()
  root.add(plane)
  solid(shape(draw => {
    draw.box(0, 0, 0, .9, 1, 3, 0, '#d9573c')
    draw.rod([0, .05, -1.4], [0, .2, -4], .55, '#d9573c')
    draw.box(0, .1, 1.7, .95, .95, .6, 0, iron)
    for (const y of [-.4, 1.15]) draw.box(0, y, .45, 8.4, .12, 1.3, 0, y > 0 ? cream : '#e0a33c')
    for (const x of [-2.9, 2.9]) for (const z of [0, .9]) draw.rod([x, -.4, z], [x, 1.15, z], .07, iron)
    for (const x of [-.4, .4]) draw.rod([x, .4, .45], [x * 1.4, 1.15, .45], .07, iron)
    draw.box(0, .3, -3.9, 2.9, .1, .8, 0, cream)
    draw.box(0, .85, -4, .1, 1.1, .85, 0, '#e0a33c')
    draw.box(0, .62, -.5, .5, .4, .5, 0, '#7a4a30')
    for (const x of [-.75, .75]) { draw.rod([x * .5, -.4, .9], [x, -1.1, .9], .08, iron); draw.box(x, -1.15, .9, .16, .5, .5, 0, '#23272a') }
  }), plane, false)
  solid(shape(draw => { draw.box(0, 0, 0, 2.3, .16, .05, 0, '#7a5638'); draw.box(0, 0, .06, .26, .26, .2, 0, cream) }), blades, false)
  blades.position.set(0, .1, 2.05)
  plane.add(blades)
  const route = (t: number) => {
    // A long oval with the runway on its eastern side.
    const a = t * .105, x = airfield.x - 14 - 118 * (1 - Math.cos(a)), z = airfield.z + 14 + 150 * Math.sin(a)
    return at.set(x, 48 - 25 * Math.max(0, Math.cos(a)) ** 6 + 3 * Math.sin(a * 3), z)
  }

  // Tonight's film at the drive-in, drawn a few times a second while somebody is there to see it.
  const film = typeof document === 'undefined' ? undefined : document.createElement('canvas')
  let reel: CanvasTexture | undefined, shown = 0
  const canvas = new MeshBasicMaterial({ color: '#d9dcd6' })
  if (film) {
    film.width = 192
    film.height = 104
    reel = new CanvasTexture(film)
    reel.colorSpace = SRGBColorSpace
    canvas.map = reel
  }
  const picture = stand(screen, 5.15, Math.PI / 2), sheet = new Mesh(new PlaneGeometry(12.6, 6.9), canvas)
  sheet.position.z = .1
  picture.add(sheet)
  function project(seconds: number, night: number) {
    const ctx = film?.getContext('2d')
    if (!ctx || !film || !reel) return
    const { width: w, height: h } = film, scene = Math.floor(seconds / 9) % 3
    const paintHills = (colour: string, base: number, tall: number, pace: number) => {
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.moveTo(0, h)
      for (let x = 0; x <= w; x += 6) ctx.lineTo(x, base - tall * (.5 + .5 * Math.sin((x + seconds * pace) * .043) * Math.cos((x + seconds * pace) * .017)))
      ctx.lineTo(w, h)
      ctx.fill()
    }
    ctx.fillStyle = night < .12 ? '#d9dcd6' : ['#f0a56a', '#24345a', '#8fc4d8'][scene]!
    ctx.fillRect(0, 0, w, h)
    if (night >= .12) {
      ctx.fillStyle = ['#ffe3a0', '#f3f0dc', '#fff6d8'][scene]!
      ctx.beginPath()
      ctx.arc(w * (.72 - .1 * scene), h * .34, 15, 0, 7)
      ctx.fill()
      paintHills(['#b8604f', '#1a2745', '#6fa08a'][scene]!, h * .66, 26, 9)
      paintHills(['#6f3a44', '#101a30', '#3f7a5a'][scene]!, h * .84, 18, 34)
      // Our hero, always riding to the right.
      const x = w * .4 + 8 * Math.sin(seconds), y = h * .74 + Math.sin(seconds * 9), spinning = seconds * 9
      ctx.strokeStyle = ctx.fillStyle = scene === 1 ? '#f0e6c8' : '#23181c'
      ctx.lineWidth = 2
      for (const dx of [-11, 11]) { ctx.beginPath(); ctx.arc(x + dx, y + 9, 7, 0, 7); ctx.moveTo(x + dx, y + 9); ctx.lineTo(x + dx + 6 * Math.cos(spinning), y + 9 + 6 * Math.sin(spinning)); ctx.stroke() }
      ctx.beginPath()
      ctx.moveTo(x - 11, y + 9); ctx.lineTo(x - 3, y - 3); ctx.lineTo(x + 8, y - 3); ctx.lineTo(x, y + 9); ctx.lineTo(x - 11, y + 9); ctx.moveTo(x + 11, y + 9); ctx.lineTo(x + 7, y - 7)
      ctx.moveTo(x + 7, y - 7); ctx.lineTo(x, y - 14); ctx.lineTo(x - 4, y - 4); ctx.lineTo(x + 2 + 3 * Math.cos(spinning), y + 5 + 3 * Math.sin(spinning))
      ctx.stroke()
      ctx.beginPath(); ctx.arc(x + 1, y - 19, 4, 0, 7); ctx.fill()
      ctx.fillStyle = 'rgba(0,0,0,.08)'
      if (Math.sin(seconds * 23) > .6) ctx.fillRect(0, 0, w, h)
    }
    reel.needsUpdate = true
  }

  const hung = [big, merry, flyer, dome, winch, tethered, picture].map(group => ({ group, x: group.position.x, z: group.position.z }))
  let horsesAngle = 0
  function update(seconds: number, dt: number, night: number, rider: Point) {
    for (const { group, x, z } of hung) group.visible = Math.hypot(x - rider.x, z - rider.z) < 700
    if (big.visible) {
      const angle = seconds * .16
      rim.rotation.z = -angle
      for (let i = 0; i < cabins; i++) {
        const a = i / cabins * Math.PI * 2 + angle
        const sway = .07 * Math.sin(seconds * 1.1 + i * 1.7)
        const gx = radius * Math.sin(a), gy = radius * Math.cos(a)
        gondolas.setMatrixAt(i, matrix.compose(at.set(gx, gy, 0), turn.setFromEuler(euler.set(0, 0, sway)), one))
        const seatIdx = wheelSeats.indexOf(i as (typeof wheelSeats)[number])
        if (seatIdx >= 0) {
          for (const side of [0, 1]) {
            const ox = side ? .28 : -.28
            wheelRiders.setMatrixAt(seatIdx * 2 + side, matrix.compose(
              at.set(gx + ox, gy - 1.78, side ? .14 : -.14),
              turn.setFromEuler(euler.set(0, side ? Math.PI : 0, sway)), one,
            ))
          }
        }
      }
      gondolas.instanceMatrix.needsUpdate = true
      wheelRiders.instanceMatrix.needsUpdate = true
      horsesAngle += .55 * dt
      spin.rotation.y = horsesAngle
      for (let i = 0; i < 8; i++) {
        const [x, z] = spot(i, 8, 2.75), a = i / 8 * Math.PI * 2, hy = 1.15 + .3 * Math.sin(seconds * 2.1 + i * 2.4)
        horses.setMatrixAt(i, matrix.compose(at.set(x, hy, z), turn.setFromEuler(euler.set(0, a + Math.PI / 2, 0)), one))
        const rIdx = horseSeats.indexOf(i as (typeof horseSeats)[number])
        if (rIdx >= 0) {
          carouselRiders.setMatrixAt(rIdx, matrix.compose(at.set(x, hy + .22, z), turn.setFromEuler(euler.set(0, a + Math.PI / 2, 0)), one))
        }
      }
      horses.instanceMatrix.needsUpdate = true
      carouselRiders.instanceMatrix.needsUpdate = true
      swingTop.rotation.y = -seconds * .92
      swingTop.rotation.z = .08 * Math.sin(seconds * .55)
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2, [x, z] = spot(i, 8, 3.1)
        const flare = .34 + .05 * Math.sin(seconds * 1.4 + i)
        chairs.setMatrixAt(i, matrix.compose(at.set(x, 0, z), turn.setFromEuler(euler.set(0, a + Math.PI / 2, flare, 'YXZ')), one))
        const sIdx = swingSeats.indexOf(i as (typeof swingSeats)[number])
        if (sIdx >= 0) {
          const out = 3.1 + Math.sin(flare) * 3.05, drop = -Math.cos(flare) * 3.05
          swingRiders.setMatrixAt(sIdx, matrix.compose(
            at.set(out * Math.sin(a), drop, out * Math.cos(a)),
            turn.setFromEuler(euler.set(0, a + Math.PI / 2, flare, 'YXZ')), one,
          ))
        }
      }
      euler.order = 'XYZ'
      chairs.instanceMatrix.needsUpdate = true
      swingRiders.instanceMatrix.needsUpdate = true
    }
    dome.rotation.y = .9 + seconds * .02
    winch.rotation.z = seconds * .35
    mills.forEach((o, i) => {
      o.angle += o.pace * (1 + .5 * Math.sin(seconds * .4 + i)) * dt
      vanes.setMatrixAt(i, matrix.compose(at.set(o.x + .18 * Math.sin(o.yaw), o.y, o.z + .18 * Math.cos(o.yaw)), turn.setFromEuler(euler.set(0, o.yaw, -o.angle, 'YXZ')), one.setScalar(o.size)))
    })
    euler.order = 'XYZ'
    one.setScalar(1)
    vanes.instanceMatrix.needsUpdate = true
    tethered.rotation.set(.035 * Math.sin(seconds * .5), .1 * Math.sin(seconds * .13), .035 * Math.cos(seconds * .37))
    const ahead = route(seconds + .3).clone(), here = route(seconds), dx = ahead.x - here.x, dz = ahead.z - here.z
    plane.position.copy(here)
    const later = route(seconds + .6), yaw = Math.atan2(dx, dz), next = Math.atan2(later.x - ahead.x, later.z - ahead.z)
    plane.rotation.set(-Math.atan2(ahead.y - plane.position.y, Math.hypot(dx, dz)), yaw, Math.max(-.6, Math.min(.6, -9 * Math.atan2(Math.sin(next - yaw), Math.cos(next - yaw)))), 'YXZ')
    blades.rotation.z = seconds * 37
    if (Math.hypot(screen.x - rider.x, screen.z - rider.z) < 130 && Math.abs(seconds - shown) > .09) {
      shown = seconds
      project(seconds, night)
    }
    // By day the screen is just a wall in the sun.
    canvas.color.setScalar(night < .12 ? .82 - .2 * night : .95)
  }
  project(0, 0)
  update(0, 0, 0, wheel)
  return { root, update, plane }
}
