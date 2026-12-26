import {
  CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, SphereGeometry,
  TorusGeometry, Vector3, type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { bus, icecream, rail, taxi, tractor, truck } from './bodywork'
import { fleet, type VehicleId, type VehicleType } from './fleet'
import { fuse } from './fuse'
import { cars } from './layout'
import { height } from './relief'

const up = new Vector3(0, 1, 0)
type Part = Mesh<BufferGeometry, MeshStandardMaterial>
type Skin = MeshStandardMaterial
// Tools to put a vehicle together out of loose parts, measured in metres and with the front facing +Z.
export type Workshop = {
  loose: Part[]
  material(colour: string, roughness?: number, metalness?: number): Skin
  lamps: { front: Skin, rear: Skin }
  glass: Skin, chrome: Skin, rubber: Skin, trim: Skin
  add(geometry: BufferGeometry, skin: Skin, px?: number, py?: number, pz?: number): Part
  box(skin: Skin, w: number, h: number, d: number, px: number, py: number, pz: number, radius?: number): Part
  oval(skin: Skin, w: number, h: number, d: number, px: number, py: number, pz: number): void
  bar(skin: Skin, a: Vector3, b: Vector3, radius: number): void
  // A side profile drawn in (length, height), extruded across the car with soft edges.
  hull(shape: Shape, skin: Skin, width: number, bevel: number, side?: number): void
  wheel(side: number, x: number, z: number, radius: number, thick?: number): void
}

// Bodywork of the whole fleet. The front faces +Z.
export function carKit() {
  const paints = new Map<string, MeshStandardMaterial>()
  function material(color: string, roughness = .7, metalness = 0) {
    const key = color + roughness + metalness
    if (!paints.has(key)) paints.set(key, new MeshStandardMaterial({ color, flatShading: true, roughness, metalness }))
    return paints.get(key)!
  }

  const lamps = { front: material('#fff3cd', .15, .2), rear: material('#a8231f', .25, .2) }
  // One set of geometry per kind and colour, however many of them drive around.
  const built = new Map<string, Group>()
  function build(type: VehicleType, colour: string) {
    const key = `${type.id} ${colour}`
    if (!built.has(key)) {
      const shop = workshop()
      if (type.tow?.rail) rail(shop, type.length, type.tow)
      built.set(key, bodywork[type.id as VehicleId](shop, colour))
    }
    return built.get(key)!.clone()
  }
  function workshop(): Workshop {
    const loose: Part[] = []
    const glass = material('#325670', .08, .55), chrome = material('#c9d0d2', .25, .6)
    const rubber = material('#1d2023', .85), trim = material('#2a3034', .6)
    function add(geometry: BufferGeometry, skin: MeshStandardMaterial, px = 0, py = 0, pz = 0) {
      const mesh = new Mesh(geometry, skin)
      mesh.position.set(px, py, pz)
      loose.push(mesh)
      return mesh
    }
    const box = (skin: MeshStandardMaterial, w: number, h: number, d: number, px: number, py: number, pz: number,
      radius = .02) => add(new RoundedBoxGeometry(w, h, d, 1, radius), skin, px, py, pz)
    function oval(skin: MeshStandardMaterial, w: number, h: number, d: number, px: number, py: number, pz: number) {
      add(new SphereGeometry(1, 10, 6), skin, px, py, pz).scale.set(w, h, d)
    }
    function bar(skin: MeshStandardMaterial, a: Vector3, b: Vector3, radius: number) {
      const mesh = add(new CylinderGeometry(radius, radius, a.distanceTo(b), 8), skin)
      mesh.position.lerpVectors(a, b, .5)
      mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    }
    function hull(shape: Shape, skin: MeshStandardMaterial, width: number, bevel: number, side = 0) {
      const geometry = new ExtrudeGeometry(shape, {
        depth: width - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
        bevelOffset: -bevel, bevelSegments: 1, curveSegments: 5,
      })
      geometry.translate(0, 0, bevel - width / 2).rotateY(-Math.PI / 2)
      add(geometry, skin, side)
    }
    function wheel(side: number, x: number, z: number, radius: number, thick = .1) {
      const rim = radius - thick
      add(new TorusGeometry(rim, thick, 6, 18), rubber, side * x, radius, z).rotation.y = Math.PI / 2
      add(new CylinderGeometry(rim * .8, rim * .8, .13, 28), trim, side * x, radius, z).rotation.z = Math.PI / 2
      add(new TorusGeometry(rim * .67, .022, 5, 18), chrome, side * (x + .075), radius, z).rotation.y = Math.PI / 2
      oval(chrome, .045, .11, .11, side * (x + .065), radius, z)
    }
    return { loose, material, lamps, glass, chrome, rubber, trim, add, box, oval, bar, hull, wheel }
  }
  const bodywork: Record<VehicleId, (shop: Workshop, colour: string) => Group> = { car: saloon, taxi, pickup, tractor, icecream, bus, truck }

  function saloon({ loose, glass, chrome, trim, add, box, oval, bar, hull, wheel }: Workshop, colour: string) {
    const paint = material(colour, .32, .25)
    const body = new Shape()
    body.moveTo(-2.06, .36)
    body.lineTo(-1.76, .34)
    body.absarc(-1.3, .34, .46, Math.PI, 0, true)
    body.lineTo(.84, .34)
    body.absarc(1.3, .34, .46, Math.PI, 0, true)
    body.lineTo(1.98, .36)
    body.quadraticCurveTo(2.14, .38, 2.12, .66)
    body.quadraticCurveTo(2.1, .84, 1.86, .87)
    body.quadraticCurveTo(1.3, .95, .9, .99)
    body.lineTo(-1.5, 1.02)
    body.quadraticCurveTo(-2.04, 1.01, -2.1, .84)
    body.quadraticCurveTo(-2.18, .48, -2.06, .36)
    // Leave metal between the top of the arch and the hood on the inset side face.
    hull(body, paint, 1.78, .035)

    const cabin = new Shape()
    cabin.moveTo(.92, .96)
    cabin.quadraticCurveTo(.55, 1.4, .3, 1.47)
    cabin.quadraticCurveTo(-.3, 1.54, -.9, 1.46)
    cabin.quadraticCurveTo(-1.2, 1.36, -1.55, .98)
    cabin.lineTo(.92, .96)
    hull(cabin, glass, 1.56, .035)
    // The greenhouse narrows towards the roof. Keep the pillars on that same taper.
    const windows = loose.at(-1)!.geometry.getAttribute('position')
    for (let i = 0; i < windows.count; i++) {
      windows.setX(i, windows.getX(i) * (1 - .24 * (windows.getY(i) - 1)))
    }
    const roof = new Shape()
    roof.moveTo(.36, 1.43)
    roof.quadraticCurveTo(.3, 1.5, .18, 1.505)
    roof.quadraticCurveTo(-.3, 1.57, -.92, 1.48)
    roof.lineTo(-1.04, 1.42)
    roof.quadraticCurveTo(-.3, 1.49, .36, 1.43)
    hull(roof, paint, 1.44, .018)

    // Underside and wheel wells.
    box(trim, 1.5, .28, 3.9, 0, .46, 0, .05)
    for (const side of [-1, 1]) {
      const edge = side * .775
      const top = side * .7
      bar(paint, new Vector3(edge, .98, .91), new Vector3(top, 1.43, .37), .04)
      bar(trim, new Vector3(side * .785, 1, -.3), new Vector3(top, 1.47, -.32), .034)
      bar(paint, new Vector3(edge, 1, -1.5), new Vector3(top, 1.43, -.98), .055)
      bar(chrome, new Vector3(side * .8, .995, .92), new Vector3(side * .8, 1.02, -1.52), .014)
      // Door seams, handles, side strip and mirror.
      for (const at of [.8, -.3, -.8]) box(trim, .008, .5, .014, side * .891, .72, at, .003)
      for (const at of [.02, -.72]) box(chrome, .022, .032, .15, side * .9, .87, at, .01)
      box(chrome, .016, .028, 1.55, side * .892, .57, 0, .007)
      bar(trim, new Vector3(side * .84, 1.02, .78), new Vector3(side * .97, 1.07, .74), .02)
      box(paint, .09, .12, .18, side * 1.0, 1.09, .73, .04)

      for (const at of [-1.3, 1.3]) {
        add(new CylinderGeometry(.453, .453, .04, 20, 1, false, 0, Math.PI), trim, side * .67, .34, at).rotation.z = Math.PI / 2
        wheel(side, .8, at, .355)
      }

      oval(lamps.front, .15, .1, .05, side * .6, .69, 2.105)
      add(new TorusGeometry(.125, .018, 8, 24), chrome, side * .6, .69, 2.125).scale.set(1.2, .82, 1)
      box(lamps.rear, .3, .15, .05, side * .6, .77, -2.125, .025)
      box(material('#e08a2c', .3, .1), .09, .06, .03, side * .72, .57, 2.12, .012)
    }
    box(trim, .66, .18, .04, 0, .66, 2.12, .02)
    for (const at of [.61, .66, .71]) box(chrome, .62, .014, .02, 0, at, 2.145, .005)
    box(chrome, 1.82, .13, .16, 0, .46, 2.09, .06)
    box(chrome, 1.82, .13, .16, 0, .47, -2.09, .06)
    for (const at of [2.18, -2.18]) box(material('#eef0ea', .5), .34, .1, .012, 0, .48, at, .004)

    return fuse(loose)
  }

  // An old farm truck: round nose, separate mudguards, a small cab and planks around the bed.
  function pickup({ loose, glass, chrome, trim, add, box, oval, bar, hull, wheel }: Workshop, colour: string) {
    const paint = material(colour, .5, .12)
    const cream = material('#efe2c4', .55, .05), wood = material('#a9794a', .85), pale = material('#c39660', .85), rust = material('#8f5637', .9)
    // From one end to the other: chassis, bonnet, cab and roof.
    box(trim, 1.1, .2, 4.3, 0, .5, 0, .04)
    const bonnet = new Shape()
    bonnet.moveTo(.6, .55)
    bonnet.lineTo(2.1, .55)
    bonnet.quadraticCurveTo(2.24, .8, 2.14, 1.02)
    bonnet.quadraticCurveTo(1.98, 1.2, 1.5, 1.25)
    bonnet.lineTo(.6, 1.3)
    hull(bonnet, paint, 1.12, .2)
    const cab = new Shape()
    cab.moveTo(-.52, .45)
    cab.lineTo(.82, .45)
    cab.lineTo(.84, 1.28)
    cab.lineTo(-.55, 1.28)
    hull(cab, paint, 1.62, .1)
    const panes = new Shape()
    panes.moveTo(.8, 1.2)
    panes.quadraticCurveTo(.68, 1.7, .52, 1.8)
    panes.lineTo(-.4, 1.8)
    panes.quadraticCurveTo(-.52, 1.6, -.52, 1.2)
    hull(panes, glass, 1.46, .09)
    const roof = new Shape()
    roof.moveTo(.62, 1.75)
    roof.quadraticCurveTo(.5, 1.98, .05, 2.02)
    roof.quadraticCurveTo(-.42, 2, -.56, 1.74)
    hull(roof, cream, 1.6, .12)
    // Mudguards, high and round, with a running board between them.
    for (const [at, reach, high] of [[1.45, .64, 1.02], [-1.45, .58, .98]] as const) for (const side of [-1, 1]) {
      const guard = new Shape()
      guard.moveTo(at - reach, .42)
      guard.quadraticCurveTo(at - reach * .95, high, at, high + .02)
      guard.quadraticCurveTo(at + reach * .95, high, at + reach, .42)
      guard.lineTo(at + .43, .42)
      guard.absarc(at, .42, .43, 0, Math.PI, false)
      hull(guard, paint, .36, .1, side * .77)
      wheel(side, .8, at, .4, .115)
    }
    for (const side of [-1, 1]) {
      box(trim, .34, .05, 1.5, side * .78, .43, 0, .02)
      bar(paint, new Vector3(side * .73, 1.26, .8), new Vector3(side * .73, 1.78, .5), .045)
      bar(paint, new Vector3(side * .74, 1.26, -.5), new Vector3(side * .74, 1.78, -.46), .06)
      box(trim, .01, .7, .016, side * .812, .92, -.42, .003)
      box(trim, .01, .7, .016, side * .812, .92, .72, .003)
      box(chrome, .03, .035, .15, side * .82, 1.12, -.26, .01)
      bar(chrome, new Vector3(side * .8, 1.3, .76), new Vector3(side * 1, 1.42, .72), .014)
      add(new CylinderGeometry(.1, .1, .03, 12), chrome, side * 1, 1.44, .71).rotation.x = Math.PI / 2
      // Big round eyes standing on the mudguards.
      oval(paint, .16, .16, .2, side * .66, 1.02, 1.92)
      oval(lamps.front, .13, .13, .05, side * .66, 1.02, 2.08)
      add(new TorusGeometry(.135, .02, 6, 16), chrome, side * .66, 1.02, 2.09)
      oval(lamps.rear, .07, .07, .035, side * .7, .74, -2.29)
      // Some winters have left their mark.
      box(rust, .02, .14, .3, side * .955, .56, 1.45 + side * .32, .01)
      box(rust, .02, .1, .22, side * .955, .6, -1.62, .01)
      // The bed: planks between posts.
      for (const [k, y] of [.98, 1.2, 1.42].entries()) box(k % 2 ? pale : wood, .05, .17, 1.68, side * .8, y, -1.42, .012)
      for (const at of [-.68, -1.42, -2.16]) box(trim, .06, .72, .07, side * .84, 1.14, at, .01)
    }
    box(wood, 1.6, .08, 1.74, 0, .84, -1.43, .01)
    for (const [k, y] of [.98, 1.2, 1.42].entries()) {
      box(k % 2 ? pale : wood, 1.56, .17, .05, 0, y, -2.24, .012)
      box(k % 2 ? pale : wood, 1.56, .17, .05, 0, y, -.62, .012)
    }
    // Grille, bumpers and the ring where the rope is tied.
    for (let k = -3; k <= 3; k++) box(chrome, .04, .42 - Math.abs(k) * .03, .05, k * .085, .84, 2.18 - Math.abs(k) * .012, .015)
    box(chrome, 1.86, .15, .1, 0, .5, 2.27, .05)
    box(chrome, 1.7, .12, .08, 0, .54, -2.27, .04)
    box(material('#eef0ea', .5), .34, .1, .012, .4, .66, -2.31, .004)
    box(trim, .14, .3, .07, 0, .72, -2.27, .02)
    add(new TorusGeometry(.07, .02, 6, 12), chrome, 0, .8, -2.32)
    // What it is taking to market: milk churns, crates of apples and a couple of sacks.
    for (const [x, z] of [[-.5, -.95], [-.12, -.98], [-.42, -1.32]] as const) {
      add(new CylinderGeometry(.16, .17, .52, 10), chrome, x, 1.14, z)
      add(new CylinderGeometry(.08, .15, .14, 10), chrome, x, 1.46, z)
      add(new CylinderGeometry(.105, .105, .05, 10), trim, x, 1.55, z)
    }
    const apples = material('#c8402f', .5)
    for (const [x, y, z] of [[.42, 1, -1.05], [.42, 1.34, -1.05], [.4, 1, -1.72]] as const) {
      box(pale, .56, .3, .5, x, y, z, .01)
      for (const [dx, dz] of [[-.16, -.12], [.02, .1], [.17, -.08], [-.1, .13]] as const) oval(apples, .08, .07, .08, x + dx, y + .17, z + dz)
    }
    for (const [x, z, turn] of [[-.38, -1.82, .3], [-.12, -1.62, -.5]] as const) {
      const sack = add(new SphereGeometry(1, 9, 6), material('#d8c49c', .95), x, 1.06, z)
      sack.scale.set(.24, .22, .3)
      sack.rotation.y = turn
    }
    return fuse(loose)
  }
  return { build, lamps }
}

// Rest the wheels on the slope.
export function settle(car: Group, x: number, z: number, yaw: number, axle: number) {
  const reach = (s: number) => height({ x: x + Math.sin(yaw) * s, z: z + Math.cos(yaw) * s })
  const front = reach(axle), back = reach(-axle)
  car.rotation.set(-Math.atan((front - back) / (2 * axle)), yaw, 0, 'YXZ')
  car.position.set(x, (front + back) / 2, z)
}

export function parkedCars() {
  const root = new Group(), { build } = carKit()
  for (const [x, z, yaw, colour] of cars) {
    const car = build(fleet.car, colour)
    settle(car, x, z, yaw, fleet.car.axle)
    root.add(car)
  }
  return root
}
