import { Group, Mesh, type BufferGeometry, type Material } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// One mesh per material: a still assembly of many small parts takes a handful of draw calls.
export function fuse(parts: readonly Mesh<BufferGeometry, Material>[], shadow = true) {
  const whole = new Group()
  for (const skin of new Set(parts.map(mesh => mesh.material))) {
    const pieces = parts.filter(mesh => mesh.material === skin).map(mesh => {
      mesh.updateMatrix()
      const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
      geometry.deleteAttribute('uv')
      return geometry.applyMatrix4(mesh.matrix)
    })
    const body = new Mesh(mergeGeometries(pieces), skin)
    body.castShadow = body.receiveShadow = shadow
    whole.add(body)
  }
  return whole
}
