import {
  Box3, BufferGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Ray, Vector3,
  type Camera, type Material, type Object3D,
} from 'three'
import { obstacles } from './world/layout'

const faded = .93, margin = .3

// Groups the pieces of one house, tree or post, so they always fade together. Long fences
// and loose plants are split into short stretches.
function owner(centre: Vector3) {
  let best = Infinity, name = ''
  obstacles.forEach(({ x, z, w, d, r }, i) => {
    if (Math.abs(centre.x - x) > w + r + 2.3 || Math.abs(centre.z - z) > d + r + 2.3) return
    const long = w + d > 5 && Math.min(w, d) === 0
    const distance = Math.hypot(Math.max(0, Math.abs(centre.x - x) - w), Math.max(0, Math.abs(centre.z - z) - d)) - r
    // Tree crowns spread well beyond the trunk; walls keep only what is attached to them.
    if (distance > (w || d ? long ? .3 : 1.1 : 2.2) || distance >= best) return
    best = distance
    name = long ? `${i}:${Math.floor((centre.x + centre.z) / 2)}` : String(i)
  })
  return name || `loose:${Math.floor(centre.x / 2)}:${Math.floor(centre.z / 2)}`
}

// Dissolve with a fine screen pattern: no sorting, and shadows stay in place.
function dissolve(material: Material) {
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    shader.vertexShader = 'attribute float veil;\nvarying float vVeil;\n' + shader.vertexShader
      .replace('#include <project_vertex>', '#include <project_vertex>\nvVeil = veil;')
    shader.fragmentShader = 'varying float vVeil;\n' + shader.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < vVeil) discard;`)
  }
  // The wrapper reads the same for every material, so keep their programs apart.
  material.customProgramCacheKey = () => key + ':veil'
}

type Piece = { veil: InstancedBufferAttribute, index: number, box: Box3, inverse: Matrix4 }

// Fades whole objects standing between the chase camera and the rider.
export function riderSightline(root: Object3D) {
  const groups = new Map<string, { bounds: Box3, pieces: Piece[], fade: number }>()
  const materials = new Set<Material>()
  root.traverse(node => {
    // Fallen leaves move around, and grass, flowers and crops are too low to hide anyone.
    if (!(node instanceof InstancedMesh) || ['litter', 'tuft', 'bud'].includes(node.name)) return
    for (const m of [node.material].flat() as Material[]) materials.add(m)
    const source = node.geometry as BufferGeometry
    source.computeBoundingBox()
    // Batches may share a geometry. Share its buffers too, but not the fading.
    const geometry = new BufferGeometry()
    geometry.setIndex(source.index)
    for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute)
    for (const { start, count, materialIndex } of source.groups) geometry.addGroup(start, count, materialIndex)
    const veil = new InstancedBufferAttribute(new Float32Array(node.count), 1)
    geometry.setAttribute('veil', veil)
    node.geometry = geometry
    for (let index = 0; index < node.count; index++) {
      const matrix = new Matrix4()
      node.getMatrixAt(index, matrix)
      const world = source.boundingBox!.clone().applyMatrix4(matrix).expandByScalar(margin)
      const name = owner(world.getCenter(new Vector3()))
      let group = groups.get(name)
      if (!group) groups.set(name, group = { bounds: new Box3(), pieces: [], fade: 0 })
      group.bounds.union(world)
      // Keep the margin in metres on every axis of a scaled or flat piece.
      const size = new Vector3().setFromMatrixScale(matrix)
      const grow = new Vector3(margin, margin, margin).divide(size.max(new Vector3(1e-3, 1e-3, 1e-3)))
      const box = source.boundingBox!.clone().expandByVector(grow)
      group.pieces.push({ veil, index, box, inverse: matrix.clone().invert() })
    }
  })
  materials.forEach(dissolve)

  const all = [...groups.values()]
  const ray = new Ray(), local = new Ray(), hit = new Vector3(), end = new Vector3(), start = new Vector3()
  // Whether the stretch from the camera to the rider crosses a box in the box's own space.
  function crosses(box: Box3, inverse?: Matrix4) {
    start.copy(ray.origin)
    end.copy(target)
    if (inverse) {
      start.applyMatrix4(inverse)
      end.applyMatrix4(inverse)
    }
    if (box.containsPoint(start)) return true
    local.origin.copy(start)
    local.direction.subVectors(end, start).normalize()
    return !!local.intersectBox(box, hit) && hit.distanceToSquared(start) < end.distanceToSquared(start)
  }
  const target = new Vector3()
  return (camera: Camera, rider: Vector3, dt = Infinity) => {
    ray.origin.copy(camera.position)
    const covering = new Set<object>()
    for (const height of [.6, 1.3]) {
      target.copy(rider)
      target.y += height
      // Stop short of the rider, so what they lean against stays solid.
      target.addScaledVector(hit.subVectors(camera.position, target).normalize(), .45)
      for (const group of all) {
        // Only what stands between the bicycle and a camera a few metres away.
        if (group.bounds.distanceToPoint(rider) > 8) continue
        if (!covering.has(group) && crosses(group.bounds)
          && group.pieces.some(piece => crosses(piece.box, piece.inverse))) covering.add(group)
      }
    }
    const blend = 1 - Math.exp(-9 * dt)
    for (const group of all) {
      const goal = covering.has(group) ? faded : 0
      if (group.fade === goal) continue
      group.fade += (goal - group.fade) * blend
      if (Math.abs(goal - group.fade) < .01) group.fade = goal
      for (const { veil, index } of group.pieces) {
        veil.setX(index, group.fade)
        veil.needsUpdate = true
      }
    }
  }
}
