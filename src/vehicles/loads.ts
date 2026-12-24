import { BoxGeometry, BufferGeometry, Group, Mesh, MeshStandardMaterial, type Object3D } from 'three'
import type { CargoKind } from '../core/contracts'
import { sketch, type Sketch } from '../world/sketch'
import { speciesGeometry } from '../world/species'
import type { Cargo } from './cargo'

// What stands on the rack, one group per kind of load. Origin at the top of the rack; backwards is +z.
export function createLoads(parcel: Object3D[], parent: Group) {
  const paint = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .72, metalness: .05 })
  const clear = new MeshStandardMaterial({ color: '#cfeaf2', transparent: true, opacity: .32, roughness: .1, metalness: .1, depthWrite: false })
  const mesh = (geometry: BufferGeometry, into: Object3D, material = paint) => {
    const part = new Mesh(geometry, material)
    part.castShadow = part.receiveShadow = true
    into.add(part)
    return part
  }
  const shape = (make: (draw: Sketch) => void) => { const draw = sketch(); make(draw); return draw.geometry() }
  const groups = new Map<CargoKind, Group>(), group = (kind: CargoKind) => {
    const made = new Group()
    made.position.set(0, .6, .87)
    made.visible = false
    parent.add(made)
    groups.set(kind, made)
    return made
  }
  // A disc or a drum, as a prism with many sides.
  const drum = (draw: Sketch, y: number, r: number, h: number, color: string, top = color, sides = 14) => {
    const points: number[] = [], sideFaces: number[] = [], cap: number[] = []
    for (const at of [y, y + h]) for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2; points.push(r * Math.sin(a), at, r * Math.cos(a)) }
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; sideFaces.push(i, j, sides + i, j, sides + j, sides + i); if (i > 1) cap.push(sides, sides + i - 1, sides + i) }
    draw.add(points, sideFaces, color)
    draw.add(points, cap, top)
  }

  // Delicate: a wedding cake that nobody should have sent by bicycle.
  const cake = group('delicate'), tiers: Group[] = []
  mesh(shape(draw => { drum(draw, 0, .24, .03, '#e8c25a'); draw.box(0, -.02, 0, .34, .05, .34, 0, '#a87c50') }), cake)
  for (const [i, [r, h, color]] of ([[.2, .13, '#fdf3ec'], [.145, .12, '#f6c3cf'], [.095, .11, '#fdf3ec']] as const).entries()) {
    const tier = new Group()
    tier.position.y = i ? [.13, .12][i - 1]! : .03
    ;(tiers[i - 1] ?? cake).add(tier)
    tiers.push(tier)
    mesh(shape(draw => {
      drum(draw, 0, r, h, color, '#fffaf4')
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; draw.box(r * Math.sin(a), h - .012, r * Math.cos(a), .035, .035, .035, a, i % 2 ? '#fffaf4' : '#e58aa8') }
      if (i === 2) { drum(draw, h, .024, .045, '#d8432f'); draw.rod([0, h + .04, 0], [.02, h + .09, 0], .008, '#5f8c41') }
    }), tier)
  }

  // Heavy: a cast-iron safe.
  mesh(shape(draw => {
    draw.box(0, .19, 0, .36, .38, .36, 0, '#3f4a50')
    draw.box(0, .19, .185, .3, .32, .02, 0, '#56646b')
    for (const x of [-.13, .13]) for (const z of [-.13, .13]) draw.box(x, -.01, z, .06, .05, .06, 0, '#2b3338')
    draw.box(.05, .2, .2, .09, .09, .02, .4, '#d9b253')
    draw.rod([-.09, .13, .21], [-.09, .27, .21], .02, '#d9b253')
    draw.box(0, .385, 0, .38, .02, .38, 0, '#2b3338')
  }), group('heavy'))

  // Light: a basket of balloons that points out where the wind blows.
  const basket = group('light'), bunch = new Group()
  mesh(shape(draw => { drum(draw, 0, .15, .15, '#c49a5a', '#8a6a44', 10); for (let i = 0; i < 5; i++) draw.box(0, .02 + i * .03, 0, .31, .008, .31, i * .3, '#a87c50') }), basket)
  bunch.position.y = .14
  basket.add(bunch)
  for (const [x, y, z, color] of [[-.13, .52, .02, '#d9574a'], [.12, .6, -.03, '#e8c25a'], [0, .76, .06, '#2f8f9a'], [.02, .46, .15, '#e58aa8']] as const) mesh(shape(draw => {
    draw.crown(x, y - .15, z, .125, .32, x * 9, color)
    draw.crown(x, y - .06, z, .128, .2, x * 9 + .5, color)
    draw.rod([0, 0, 0], [x, y - .14, z], .006, '#f3ecdc')
  }), bunch)

  // Alive: a hen in a crate, with opinions about the route.
  const coop = group('alive'), hen = new Group()
  mesh(shape(draw => {
    draw.box(0, .02, 0, .42, .04, .42, 0, '#a87c50')
    for (const x of [-.2, .2]) for (const z of [-.2, .2]) draw.box(x, .2, z, .035, .4, .035, 0, '#8a5f3a')
    for (const y of [.12, .25, .38]) { for (const z of [-.2, .2]) draw.box(0, y, z, .42, .035, .02, 0, '#b88a58'); for (const x of [-.2, .2]) draw.box(x, y, 0, .02, .035, .42, 0, '#b88a58') }
    for (let i = 0; i < 9; i++) draw.box(.13 * Math.sin(i * 2.4), .055, .13 * Math.cos(i * 1.7), .14, .012, .02, i, '#e0c070')
  }), coop)
  const bird = mesh(speciesGeometry('hen'), hen)
  bird.scale.setScalar(.82)
  bird.position.y = .03
  bird.rotation.y = Math.PI
  coop.add(hen)

  // Liquid: a glass tank, and what is inside minding its own business.
  const tank = group('liquid'), water = new Group()
  mesh(shape(draw => { draw.box(0, .01, 0, .4, .04, .4, 0, '#7a5638'); draw.box(0, .43, 0, .4, .03, .4, 0, '#7a5638'); for (const x of [-.185, .185]) for (const z of [-.185, .185]) draw.box(x, .22, z, .022, .42, .022, 0, '#7a5638') }), tank)
  water.position.y = .03
  tank.add(water)
  const body = mesh(new BoxGeometry(.35, .26, .35, 6, 1, 1), water, new MeshStandardMaterial({ color: '#2f9fd0', roughness: .15, metalness: .1, flatShading: true }))
  body.position.y = .13
  const surface = body.geometry.getAttribute('position'), level = Float32Array.from(surface.array)
  mesh(new BoxGeometry(.37, .38, .37), tank, clear).position.y = .22

  // Wide: planks across the rack, with a red rag at each end as the law asks.
  mesh(shape(draw => {
    for (let i = 0; i < 4; i++) draw.box(.01 * (i % 2 ? 1 : -1), .02 + (i > 1 ? .05 : 0), -.09 + (i % 2) * .17, 1.6, .042, .15, 0, ['#c49a5a', '#b88a4e', '#d0a868', '#bd9255'][i]!)
    for (const x of [-.12, .12]) draw.box(x, .05, 0, .04, .12, .36, 0, '#3f6f8a')
    for (const x of [-.79, .79]) { draw.box(x, -.06, .06, .02, .2, .15, 0, '#d8432f'); draw.box(x, .05, 0, .025, .1, .34, 0, '#d8432f') }
  }), group('wide'))

  // Tall: five parcels, each a little less sure than the one below.
  const pile = group('tall'), boxes: Group[] = []
  for (const [i, [w, h, color]] of ([[.4, .3, '#d68a43'], [.36, .26, '#c9a06a'], [.33, .28, '#8fb0a4'], [.28, .22, '#d9786a'], [.2, .18, '#e8c25a']] as const).entries()) {
    const box = new Group()
    box.position.y = i ? [.3, .26, .28, .22][i - 1]! : 0
    ;(boxes[i - 1] ?? pile).add(box)
    boxes.push(box)
    mesh(shape(draw => { draw.box(0, h / 2, 0, w, h - .008, w * .94, i * .13 - .2, color); draw.box(0, h / 2, 0, w * 1.01, h - .004, .05, i * .13 - .2, '#ffdf98'); draw.box(0, h - .003, 0, .05, .004, w * .95, i * .13 - .2, '#ffdf98') }), box)
  }

  let shown: CargoKind | undefined
  return function show({ kind, pose }: Cargo) {
    if (kind !== shown) {
      shown = kind
      for (const part of parcel) part.visible = kind === 'normal'
      for (const [name, made] of groups) made.visible = name === kind
    }
    const { lean, slosh, gust, damaged, calm, pull, rest, time } = pose
    if (kind === 'delicate') tiers.forEach((tier, i) => {
      // Each tier slides and leans on the one below. Once ruined it stays ruined.
      tier.rotation.z = -lean * (damaged ? .34 : .2) * (i ? 1 : .45)
      tier.position.x = lean * (i ? damaged ? .09 : .05 : .02)
      tier.scale.y = damaged ? [.62, .55, .8][i]! : 1
    })
    if (kind === 'tall') boxes.forEach((box, i) => { box.rotation.z = -lean * .34 * (i ? 1 : .4); box.rotation.x = .012 * Math.sin(time * 3 + i) })
    if (kind === 'light') bunch.rotation.set(.18 + .05 * Math.sin(time * 2.3), .2 * Math.sin(time * .7), -gust * .75 - lean * .4 + .05 * Math.sin(time * 5.1))
    if (kind === 'liquid') {
      // Only the top moves: it climbs one side and leaves the other.
      for (let i = 0; i < surface.count; i++) if (level[i * 3 + 1]! > 0) surface.setY(i, level[i * 3 + 1]! + Math.max(-.2, Math.min(.12, slosh * level[i * 3]! * .85 + .012 * Math.sin(time * 9 + i))))
      surface.needsUpdate = true
      body.geometry.computeVertexNormals()
    }
    if (kind === 'alive') {
      // Asleep after the bell; otherwise fidgeting, and leaning out before every tug.
      const eager = rest < 1 ? 1 - rest : 0, awake = calm ? 0 : 1
      hen.position.set(pull * .13 + awake * .02 * Math.sin(time * 6), awake * (.02 + .05 * Math.max(0, Math.sin(time * 9)) * eager + .1 * Math.abs(pull)) - (calm ? .08 : 0), 0)
      hen.rotation.set(0, pull * 1.2 + awake * (.5 * Math.sin(time * .9) + eager * .4 * Math.sin(time * 14)), -pull * .5)
    }
  }
}
