import { expect, test } from 'vitest'
import { Group, InstancedMesh, Mesh, MeshLambertMaterial, PerspectiveCamera, Vector3 } from 'three'
import { riderSightline } from '../../src/sightline'

test('el recorte despeja la cámara sin cortar el piso ni el paisaje frente al ciclista', () => {
  const root = new Group()
  const scenery = new MeshLambertMaterial()
  const floor = new Mesh(undefined, new MeshLambertMaterial())
  root.add(new InstancedMesh(floor.geometry, scenery, 1), floor)
  const follow = riderSightline(root)
  const camera = new PerspectiveCamera()
  const rider = new Vector3(9, 2, 9)
  const hidden = (x: number, z: number) =>
    scenery.clippingPlanes!.every(p => p.distanceToPoint(new Vector3(x, 3, z)) < 0)
  camera.position.set(9, 5, 13)
  follow(camera, rider)
  expect(scenery.clipIntersection).toBe(true)
  expect(hidden(9, 12)).toBe(true)
  expect(hidden(9, 8)).toBe(false)
  expect(hidden(12, 10)).toBe(false)
  expect(floor.material.clippingPlanes).toBeNull()
  camera.position.set(5, 5, 9)
  follow(camera, rider)
  expect(hidden(6, 9)).toBe(true)
  expect(hidden(9, 12)).toBe(false)
})
