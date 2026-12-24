import { BatchedMesh, type BufferGeometry, type Material } from 'three'

// Many separate pieces drawn with one call, each culled on its own: whatever is far away goes here.
export function createCrowd(material: Material, pieces: number, vertices: number, indices: number) {
  const mesh = new BatchedMesh(pieces, vertices, indices, material)
  mesh.frustumCulled = false
  mesh.sortObjects = false
  let room = { vertices, indices }
  return {
    mesh,
    add(geometry: BufferGeometry) {
      const corners = geometry.getAttribute('position').count, sides = geometry.index?.count ?? 0
      if (corners > room.vertices || sides > room.indices) {
        // More country than expected: make space for half as much again.
        const more = { vertices: Math.ceil(vertices * .5) + corners, indices: Math.ceil(indices * .5) + sides }
        vertices += more.vertices
        indices += more.indices
        room = { vertices: room.vertices + more.vertices, indices: room.indices + more.indices }
        mesh.setGeometrySize(vertices, indices)
      }
      room = { vertices: room.vertices - corners, indices: room.indices - sides }
      const id = mesh.addInstance(mesh.addGeometry(geometry))
      geometry.dispose()
      return { show(visible: boolean) { if (mesh.getVisibleAt(id) !== visible) mesh.setVisibleAt(id, visible) } }
    },
  }
}
