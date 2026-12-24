import {
  AdditiveBlending, BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  SphereGeometry, type BufferGeometry, type Material,
} from 'three'
import { fuse } from './fuse'
import { camp, lighthouse, mill, turbines } from './outland'
import { groundHeight } from './relief'
import { windfarm } from './stops/south'

// The moving parts of the landscape: sails, rotors, balloons, the lamp of the lighthouse and the campfire.
export function createAttractions() {
  const root = new Group()
  const paints = new Map<string, MeshLambertMaterial>()
  const paint = (color: string) => {
    if (!paints.has(color)) paints.set(color, new MeshLambertMaterial({ color, flatShading: true }))
    return paints.get(color)!
  }
  function add(parent: Group, geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const place = (x: number, y: number, z: number, yaw = 0) => {
    const group = new Group()
    group.position.set(x, groundHeight({ x, z }) + y, z)
    group.rotation.y = yaw
    root.add(group)
    return group
  }

  const rotors: { hub: Group, pace: number }[] = []
  ;[...turbines, ...windfarm].forEach(([x, z, h], i) => {
    const hub = place(x, h, z, -2.2)
    add(hub, new BoxGeometry(1, 1, 2.6), paint('#e8ebe8'), 0, 0, -.6)
    const rotor = new Group()
    rotor.position.z = .95
    hub.add(rotor)
    add(rotor, new ConeGeometry(.55, 1, 8).rotateX(Math.PI / 2), paint('#d9dedd'))
    for (let k = 0; k < 3; k++) {
      const blade = new Group()
      blade.rotation.z = k * Math.PI * 2 / 3
      rotor.add(blade)
      const mesh = add(blade, new ConeGeometry(.5, 11, 4).translate(0, 5.8, 0), paint('#f4f6f3'))
      mesh.scale.z = .22
      mesh.castShadow = true
    }
    rotors.push({ hub: rotor, pace: .8 + i * .13 })
  })
  {
    const hub = place(mill.x, 8.1, mill.z)
    const sails = new Group()
    sails.position.z = 2.25
    hub.add(sails)
    for (let k = 0; k < 4; k++) {
      const arm = new Group()
      arm.rotation.z = k * Math.PI / 2
      sails.add(arm)
      add(arm, new BoxGeometry(.16, 5.6, .12), paint('#6b4a34'), 0, 2.8, 0).castShadow = true
      add(arm, new BoxGeometry(1.15, 4.1, .05), paint('#f5e8c9'), .62, 3.3, 0).castShadow = true
      for (let j = 0; j < 5; j++) add(arm, new BoxGeometry(1.2, .07, .09), paint('#6b4a34'), .62, 1.5 + j * .9, 0)
    }
    // Bake each arm, already turned, into one set of sails.
    sails.updateMatrixWorld(true)
    const still = sails.children.flatMap(arm => arm.children.map(part => {
      const { geometry, material } = part as Mesh<BufferGeometry, Material>
      part.updateMatrix()
      return new Mesh(geometry.clone().applyMatrix4(part.matrix).applyMatrix4(arm.matrix), material)
    }))
    sails.clear()
    sails.add(fuse(still))
    rotors.push({ hub: sails, pace: .55 })
  }

  const balloons = ([[-38, 46, 34, '#d8432f', '#f7e3b4'], [70, 60, 46, '#2f7fa8', '#f5c04a'], [30, 52, 128, '#7a4aa0', '#f39a4a'],
    [152, 58, 10, '#2f8f72', '#f6ead0']] as const).map(([x, y, z, main, accent], i) => {
    const balloon = new Group()
    root.add(balloon)
    // Vertical gores in two colours.
    for (let k = 0; k < 12; k++)
      add(balloon, new SphereGeometry(5.2, 2, 12, k * Math.PI / 6, Math.PI / 6, 0, 2.35), paint(k % 2 ? main : accent)).scale.y = 1.16
    add(balloon, new ConeGeometry(3.7, 4.2, 12, 1, true).rotateX(Math.PI), paint(main), 0, -6.2, 0)
    add(balloon, new BoxGeometry(1.5, 1.1, 1.5), paint('#8a5a33'), 0, -10.2, 0)
    for (const sx of [-.7, .7]) for (const sz of [-.7, .7]) add(balloon, new CylinderGeometry(.03, .03, 2.2, 4), paint('#4a3a2c'), sx, -9, sz)
    const envelope = fuse(balloon.children as Mesh<BufferGeometry, Material>[], false)
    balloon.clear()
    balloon.add(envelope)
    const flame = add(balloon, new ConeGeometry(.35, 1.4, 6), new MeshBasicMaterial({ color: '#ffb347' }), 0, -8.6, 0)
    return { balloon, flame, x, y, z, i }
  })

  // Two opposite beams that sweep the lake after dark.
  const lamp = place(lighthouse.x, 13.6, lighthouse.z)
  const shine = new MeshBasicMaterial({ color: '#ffe9b0', transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false, opacity: 0, vertexColors: true })
  for (const side of [-1, 1]) for (const [radius, length] of [[5.5, 90], [2.6, 60]] as const) {
    const cone = new ConeGeometry(radius, length, 14, 6, true).translate(0, -length / 2, 0)
    // Additive light: fading to black dissolves the far end.
    const reach = Array.from({ length: cone.attributes.position!.count }, (_, i) => (1 + cone.attributes.position!.getY(i) / length) ** 1.6)
    cone.setAttribute('color', new Float32BufferAttribute(reach.flatMap(v => [v, v, v]), 3))
    add(lamp, cone.rotateZ(side * Math.PI / 2), shine)
  }

  const fire = place(camp.x, .12, camp.z)
  const flames = (['#ff7a2c', '#ffb23c', '#ffe08a'] as const).map((color, i) =>
    add(fire, new ConeGeometry(.3 - i * .075, .95 - i * .16, 6).translate(0, .45 - i * .08, 0), new MeshBasicMaterial({ color })))
  for (const { hub } of rotors) hub.rotation.z = hub.id

  function update(seconds: number, dt: number, night: number) {
    for (const { hub, pace } of rotors) hub.rotation.z += pace * dt
    for (const { balloon, flame, x, y, z, i } of balloons) {
      const t = seconds * .016 + i * 1.9
      balloon.position.set(x + 24 * Math.sin(t), y + 3.5 * Math.sin(t * 2.3 + i), z + 18 * Math.cos(t * .8))
      const burn = Math.max(0, Math.sin(seconds * .5 + i * 2.2) - .45)
      flame.scale.setScalar(burn > 0 ? .5 + burn * (1.4 + .4 * Math.sin(seconds * 31)) : .001)
    }
    lamp.rotation.y = seconds * .5
    lamp.visible = night > .04
    shine.opacity = .13 * night
    flames.forEach((flame, i) => flame.scale.set(1, .85 + .25 * Math.sin(seconds * (11 + i * 4)) * Math.sin(seconds * 7 + i), 1))
  }
  update(0, 0, 0)
  return { root, update, fire: { x: camp.x, y: groundHeight(camp) + .9, z: camp.z } }
}
