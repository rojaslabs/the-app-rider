import {
  CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, SphereGeometry,
  TorusGeometry, Vector3, type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { fleet, type VehicleType } from './fleet'
import { fuse } from './fuse'
import { cars } from './layout'
import { height } from './relief'

const up = new Vector3(0, 1, 0)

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
  function build({ id }: VehicleType, colour: string) {
    const key = `${id} ${colour}`
    if (!built.has(key)) built.set(key, saloon(colour))
    return built.get(key)!.clone()
  }
  function saloon(colour: string) {
    const loose: Mesh<BufferGeometry, MeshStandardMaterial>[] = []
    const paint = material(colour, .32, .25), glass = material('#325670', .08, .55)
    const chrome = material('#c9d0d2', .25, .6), rubber = material('#1d2023', .85)
    const trim = material('#2a3034', .6)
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
    // A side profile drawn in (length, height), extruded across the car with soft edges.
    function hull(shape: Shape, skin: MeshStandardMaterial, width: number, bevel: number) {
      const geometry = new ExtrudeGeometry(shape, {
        depth: width - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
        bevelOffset: -bevel, bevelSegments: 1, curveSegments: 5,
      })
      geometry.translate(0, 0, bevel - width / 2).rotateY(-Math.PI / 2)
      add(geometry, skin)
    }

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
    hull(body, paint, 1.78, .13)

    const cabin = new Shape()
    cabin.moveTo(.92, .96)
    cabin.quadraticCurveTo(.55, 1.4, .3, 1.47)
    cabin.quadraticCurveTo(-.3, 1.54, -.9, 1.46)
    cabin.quadraticCurveTo(-1.2, 1.36, -1.55, .98)
    cabin.lineTo(.92, .96)
    hull(cabin, glass, 1.56, .08)
    const roof = new Shape()
    roof.moveTo(.36, 1.43)
    roof.quadraticCurveTo(.3, 1.5, .18, 1.505)
    roof.quadraticCurveTo(-.3, 1.57, -.92, 1.48)
    roof.lineTo(-1.04, 1.42)
    roof.quadraticCurveTo(-.3, 1.49, .36, 1.43)
    hull(roof, paint, 1.6, .03)

    // Underside and wheel wells.
    box(trim, 1.5, .28, 3.9, 0, .46, 0, .05)
    for (const side of [-1, 1]) {
      const edge = side * .775
      bar(paint, new Vector3(edge, .98, .91), new Vector3(edge, 1.43, .37), .03)
      bar(paint, new Vector3(side * .785, 1, -.3), new Vector3(side * .775, 1.47, -.32), .034)
      bar(paint, new Vector3(edge, 1, -1.5), new Vector3(edge, 1.41, -.98), .055)
      bar(chrome, new Vector3(side * .8, .995, .92), new Vector3(side * .8, 1.02, -1.52), .014)
      // Door seams, handles, side strip and mirror.
      for (const at of [.86, -.3, -.98]) box(trim, .008, .54, .014, side * .891, .72, at, .003)
      for (const at of [.02, -.72]) box(chrome, .022, .032, .15, side * .9, .87, at, .01)
      box(chrome, .016, .028, 1.55, side * .892, .57, 0, .007)
      bar(trim, new Vector3(side * .84, 1.02, .78), new Vector3(side * .97, 1.07, .74), .02)
      box(paint, .09, .12, .18, side * 1.0, 1.09, .73, .04)

      for (const at of [-1.3, 1.3]) {
        add(new TorusGeometry(.255, .1, 6, 18), rubber, side * .8, .355, at).rotation.y = Math.PI / 2
        add(new CylinderGeometry(.2, .2, .13, 28), trim, side * .8, .355, at).rotation.z = Math.PI / 2
        add(new TorusGeometry(.17, .022, 5, 18), chrome, side * .875, .355, at).rotation.y = Math.PI / 2
        oval(chrome, .045, .11, .11, side * .865, .355, at)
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
