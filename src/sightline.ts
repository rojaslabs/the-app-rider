import {
  Box3, BufferGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Ray, Vector3,
  type Camera, type Material, type Object3D,
} from 'three'
import { obstacles } from './world/layout'
import { finish } from './world/ground'
import type { Body } from './world/zones'

const faded = .93, margin = .3

// Groups the pieces of one house, tree or post, so they always fade together. Long fences
// and loose plants are split into short stretches.
function owner(centre: Vector3, bodies: (centre: Vector3) => readonly (readonly [number, Body])[]) {
  let best = Infinity, name = ''
  bodies(centre).forEach(([i, { x, z, w, d, r }]) => {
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

// Bodies by squares of 8 m, with room around for whatever hangs over.
const cell = 8, none: readonly (readonly [number, Body])[] = []
function catalogue(bodies: readonly Body[]) {
  const squares = new Map<number, [number, Body][]>(), key = (i: number, j: number) => (i + 500) * 1000 + j + 500
  bodies.forEach((o, n) => {
    const w = o.w + o.r + 2.3, d = o.d + o.r + 2.3
    for (let i = Math.floor((o.x - w) / cell); i <= Math.floor((o.x + w) / cell); i++) for (let j = Math.floor((o.z - d) / cell); j <= Math.floor((o.z + d) / cell); j++) {
      const list = squares.get(key(i, j))
      if (list) list.push([n, o])
      else squares.set(key(i, j), [[n, o]])
    }
  })
  return ({ x, z }: Vector3) => squares.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? none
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

type Thing = { bounds: Box3, pieces: Piece[], fade: number }
type Piece = { veil: InstancedBufferAttribute, index: number, box: Box3, inverse: Matrix4 }

// Fades whole objects standing between the chase camera and the rider.
export function riderSightline(root: Object3D) {
  const materials = new Set<Material>()
  // Everything in one part of the world, sorted into objects. It rests now and then, so that whoever
  // brings in new country can spread the work over several frames.
  function* sort(part: Object3D, bodies: readonly Body[]): Generator<void, Thing[]> {
    const groups = new Map<string, Thing>(), batches: InstancedMesh[] = [], near = catalogue(bodies)
    part.traverse(node => {
      // Fallen leaves move around, and grass, flowers and crops are too low to hide anyone.
      if (node instanceof InstancedMesh && !['litter', 'tuft', 'bud'].includes(node.name)) batches.push(node)
    })
    for (const node of batches) {
      for (const m of [node.material].flat() as Material[]) if (!materials.has(m)) {
        materials.add(m)
        dissolve(m)
      }
      const source = node.geometry as BufferGeometry
      if (!source.boundingBox) source.computeBoundingBox()
      // Batches may share a geometry. Share its buffers too, but not the fading.
      const geometry = new BufferGeometry()
      geometry.setIndex(source.index)
      for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute)
      for (const { start, count, materialIndex } of source.groups) geometry.addGroup(start, count, materialIndex)
      const veil = new InstancedBufferAttribute(new Float32Array(node.count), 1)
      geometry.setAttribute('veil', veil)
      node.geometry = geometry
      for (let index = 0; index < node.count; index++) {
        if (index % 60 === 59) yield
        const matrix = new Matrix4()
        node.getMatrixAt(index, matrix)
        const raw = source.boundingBox!.clone().applyMatrix4(matrix)
        const rawSize = raw.getSize(new Vector3())
        // Flat floor slabs, paving blocks, curbs and boardwalk planks never block the chase camera.
        if (rawSize.y < .42 && Math.max(rawSize.x, rawSize.z) > 1.8) continue
        const world = raw.expandByScalar(margin)
        const name = owner(world.getCenter(new Vector3()), near)
        let group = groups.get(name)
        if (!group) groups.set(name, group = { bounds: new Box3(), pieces: [], fade: 0 })
        group.bounds.union(world)
        // Keep the margin in metres on every axis of a scaled or flat piece.
        const size = new Vector3().setFromMatrixScale(matrix)
        const grow = new Vector3(margin, margin, margin).divide(size.max(new Vector3(1e-3, 1e-3, 1e-3)))
        const box = source.boundingBox!.clone().expandByVector(grow)
        group.pieces.push({ veil, index, box, inverse: matrix.clone().invert() })
      }
    }
    return [...groups.values()]
  }
  const parts = new Map<Object3D, Thing[]>([[root, finish(sort(root, obstacles))]])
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
  function clear(camera: Camera, rider: Vector3, dt = Infinity) {
    ray.origin.copy(camera.position)
    const covering = new Set<object>()
    for (const height of [.6, 1.3]) {
      target.copy(rider)
      target.y += height
      // Stop short of the rider, so what they lean against stays solid.
      target.addScaledVector(hit.subVectors(camera.position, target).normalize(), .45)
      for (const all of parts.values()) for (const group of all) {
        // Only what stands between the bicycle and a camera a few metres away.
        if (group.bounds.distanceToPoint(rider) > 8) continue
        if (!covering.has(group) && crosses(group.bounds)
          && group.pieces.some(piece => crosses(piece.box, piece.inverse))) covering.add(group)
      }
    }
    const blend = 1 - Math.exp(-9 * dt)
    for (const all of parts.values()) for (const group of all) {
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
  return Object.assign(clear, {
    *add(part: Object3D, bodies: readonly Body[]) { parts.set(part, yield* sort(part, bodies)) },
    remove(part: Object3D) {
      if (!parts.delete(part)) return
      part.traverse(node => {
        if (!(node instanceof InstancedMesh)) return
        const geometry = node.geometry as BufferGeometry
        if (!geometry.hasAttribute('veil')) return
        // Everything but the fading belongs to other batches too.
        for (const name of Object.keys(geometry.attributes)) if (name !== 'veil') geometry.deleteAttribute(name)
        geometry.setIndex(null)
        geometry.dispose()
      })
    },
  })
}
