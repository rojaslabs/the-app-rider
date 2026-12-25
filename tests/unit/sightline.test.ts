import { expect, test } from 'vitest'
import { BoxGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, PerspectiveCamera, Vector3 } from 'three'
import { riderSightline } from '../../src/sightline'
import { sweepView } from '../../src/world/blockers'
import { homes } from '../../src/world/layout'

const [x, z] = homes[1]

test('desvanece la casa completa solo mientras tapa al ciclista', () => {
  const root = new Group()
  const shared = new BoxGeometry()
  // Lower and upper halves of the house, plus a neighbour with the same geometry.
  const walls = new InstancedMesh(shared, new MeshLambertMaterial(), 2)
  walls.setMatrixAt(0, new Matrix4().makeScale(6, 3, 6).setPosition(x, 1.5, z))
  walls.setMatrixAt(1, new Matrix4().makeScale(6, 3, 6).setPosition(homes[3][0], 1.5, homes[3][1]))
  const roof = new InstancedMesh(shared, new MeshLambertMaterial(), 1)
  roof.setMatrixAt(0, new Matrix4().makeScale(7, 2, 7).setPosition(x, 5, z))
  const floor = new Mesh(shared, new MeshLambertMaterial())
  root.add(walls, roof, floor)
  const follow = riderSightline(root)
  const veil = (mesh: InstancedMesh, i = 0) => mesh.geometry.getAttribute('veil').getX(i)
  const camera = new PerspectiveCamera()
  const rider = new Vector3(x + 4.5, 0, z)

  camera.position.set(x + 1, 2.5, z)
  follow(camera, rider, .05)
  expect(veil(walls)).toBeGreaterThan(.1)
  expect(veil(walls)).toBeLessThan(.6)
  expect(veil(roof)).toBe(veil(walls))
  expect(veil(walls, 1)).toBe(0)
  expect(floor.geometry.getAttribute('veil')).toBeUndefined()

  // Alongside the house, with a clear view, nothing fades.
  camera.position.set(x + 4.5, 2.5, z + 5)
  follow(camera, rider)
  expect(veil(walls)).toBe(0)
  expect(veil(roof)).toBe(0)
})

test('la cámara se detiene antes de entrar en una casa', () => {
  const rider = { x: x + 4.5, z }
  const { position, blocked } = sweepView(rider, { x: x - 1, z }, .22)
  expect(blocked).toBe(true)
  expect(position.x).toBeGreaterThan(x + 2.95 + .36)
  expect(sweepView(rider, { x: rider.x, z: z + 5 }, .22).blocked).toBe(false)
})

test('el piso de adoquín bajo una fuente o edificio nunca se desvanece', () => {
  const root = new Group(), shared = new BoxGeometry()
  const fx = -4, fz = -213 // Plaza de los Tilos fountain
  const batch = new InstancedMesh(shared, new MeshLambertMaterial(), 2)
  batch.setMatrixAt(0, new Matrix4().makeScale(40, .21, 62).setPosition(fx, -.08, fz)) // plaza paving floor
  batch.setMatrixAt(1, new Matrix4().makeScale(4, 3, 4).setPosition(fx, 1.5, fz)) // fountain core
  root.add(batch)
  const follow = riderSightline(root)
  const veil = (i: number) => batch.geometry.getAttribute('veil').getX(i)
  const camera = new PerspectiveCamera()
  camera.position.set(fx - 5, 2.2, fz)
  follow(camera, new Vector3(fx + 5, 0, fz), 1)
  expect(veil(1)).toBeGreaterThan(.8)
  expect(veil(0)).toBe(0)
})
