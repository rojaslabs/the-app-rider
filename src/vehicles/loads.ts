import { Box3, BoxGeometry, BufferGeometry, Group, Mesh, MeshStandardMaterial, Vector3, type Object3D } from 'three'
import type { CargoKind, LoadLook } from '../core/contracts'
import { hen as henShape } from '../core/shapes/hen'
import { lantern } from '../core/shapes/lantern'
import { sketch, type Sketch } from '../core/shapes/sketch'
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
  const groups = new Map<CargoKind | LoadLook, Group>(), group = (kind: CargoKind | LoadLook) => {
    const made = new Group()
    made.position.set(0, .745, .76)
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

  // Heavy: two sacks of flour straight from the mill, one across the other.
  mesh(shape(draw => {
    const sack = (y: number, yaw: number, cloth: string) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), points: number[] = [], faces: number[] = [], sides = 10
      // Full in the middle, gathered and tied at one end.
      const rings = [[-.27, .06], [-.25, .115], [-.12, .15], [.06, .152], [.19, .115], [.235, .045], [.26, .07], [.285, .05]] as const
      for (const [along, r] of rings) for (let i = 0; i < sides; i++) {
        const a = (i + .5) / sides * Math.PI * 2, u = Math.cos(a) * r * 1.18, v = Math.max(-.105, Math.sin(a) * r * .92)
        points.push(along * c + u * s, y + .105 + v, -along * s + u * c)
      }
      for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides, p = k * sides + i, q = k * sides + j
        faces.push(p, p + sides, q, q, p + sides, q + sides)
      }
      for (let i = 2; i < sides; i++) faces.push(0, i - 1, i, (rings.length - 1) * sides, (rings.length - 1) * sides + i, (rings.length - 1) * sides + i - 1)
      draw.add(points, faces, cloth)
      draw.box(.212 * c, y + .105, -.212 * s, .025, .11, .13, yaw, '#b8763a')
      // The mill, stencilled on top.
      for (const turned of [.785, -.785]) draw.box(-.03 * c, y + .243, .03 * s, .15, .006, .026, yaw + turned, '#4a7a94')
    }
    sack(0, .1, '#efe4cb')
    sack(.215, 1.45, '#f7eeda')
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
  const bird = mesh(henShape(), hen)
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

  // Lanterns for the bandstand, standing in a crate and tied together.
  const crate = group('lanterns'), bundle = new Group(), ropes = [.42, .76]
  mesh(shape(draw => {
    draw.box(0, .02, 0, .36, .04, .36, 0, '#8a5f3a')
    for (const y of [.09, .21]) { for (const z of [-.17, .17]) draw.box(0, y, z, .37, .09, .025, 0, y > .1 ? '#b88a58' : '#a87c50'); for (const x of [-.17, .17]) draw.box(x, y, 0, .025, .09, .33, 0, y > .1 ? '#b88a58' : '#a87c50') }
    for (const x of [-.165, .165]) for (const z of [-.165, .165]) draw.box(x, .14, z, .035, .27, .035, 0, '#7a5638')
  }), crate)
  const panes = sketch()
  mesh(shape(draw => {
    for (let i = 0; i < 7; i++) {
      // One in the middle, taller, and the others leaning out around it.
      const a = i * Math.PI / 3 + .3, out = i ? .1 : 0, l = Math.hypot(1, out), axis = [out * Math.sin(a) / l, 1 / l, out * Math.cos(a) / l] as const
      lantern(draw, panes, [i ? .05 * Math.sin(a) : 0, .04, i ? .05 * Math.cos(a) : 0], axis, i ? 1.3 + .1 * (i % 2) : 1.56, .95)
    }
    for (const y of ropes) drum(draw, y - .02, .062 + .1 * y, .045, '#d9574a', '#d9574a', 9)
  }), bundle)
  mesh(panes.geometry(), bundle)
  crate.add(bundle)

  let shown: CargoKind | LoadLook | undefined, bare: boolean | undefined
  function show({ kind, look, pose, empty }: Cargo) {
    if ((look ?? kind) !== shown || empty !== bare) {
      shown = look ?? kind
      bare = empty
      for (const part of parcel) part.visible = kind === 'normal' && !empty
      for (const [name, made] of groups) made.visible = name === shown
    }
    const { lean, slosh, gust, damaged, calm, pull, rest, time } = pose
    if (kind === 'delicate') tiers.forEach((tier, i) => {
      // Each tier slides and leans on the one below. Once ruined it stays ruined.
      tier.rotation.z = -lean * (damaged ? .34 : .2) * (i ? 1 : .45)
      tier.position.x = lean * (i ? damaged ? .09 : .05 : .02)
      tier.scale.y = damaged ? [.62, .55, .8][i]! : 1
    })
    if (kind === 'tall') boxes.forEach((box, i) => { box.rotation.z = -lean * .34 * (i ? 1 : .4); box.rotation.x = .012 * Math.sin(time * 3 + i) })
    if (shown === 'lanterns') bundle.rotation.set(.008 * Math.sin(time * 3.1), 0, -lean * .62 + .006 * Math.sin(time * 4.3))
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

  // The same load on its own, standing on its base wherever the rack has it now.
  function take() {
    const copy = new Group(), base = new Vector3(), box = new Box3(), group = shown && groups.get(shown)
    parent.updateWorldMatrix(true, true)
    for (const part of group ? [group] : parcel) {
      const twin = part.clone()
      part.matrixWorld.decompose(twin.position, twin.quaternion, twin.scale)
      twin.visible = true
      copy.add(twin)
    }
    box.setFromObject(copy).getCenter(base).setY(box.min.y)
    for (const twin of copy.children) twin.position.sub(base)
    copy.position.copy(base)
    return copy
  }
  return { show, take }
}
