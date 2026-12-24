import { Float32BufferAttribute, Matrix4, MeshStandardMaterial, Skeleton, SkinnedMesh, Uint16BufferAttribute, type Bone, type BufferGeometry, type Mesh, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Colour, metal and roughness come from each vertex, so that every paint shares one material.
function enamel() {
  const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true })
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 finish;\nvarying vec2 vFinish;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFinish;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.x;')
  }
  material.customProgramCacheKey = () => 'enamel'
  return material
}

// Many small rigid parts drawn at once. Every part follows what it hung from, or itself when it is one
// of those that move on their own: those nodes stay in place as the bones of a single mesh.
export function weld(parts: readonly Mesh<BufferGeometry, MeshStandardMaterial>[], moving: ReadonlySet<Object3D> = new Set()) {
  const bones: Object3D[] = [], pieces = parts.map(part => {
    const own = moving.has(part), node = own ? part : part.parent!
    if (!bones.includes(node)) bones.push(node)
    const piece = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone(), n = piece.getAttribute('position').count
    piece.deleteAttribute('uv')
    if (!own) {
      part.updateMatrix()
      piece.applyMatrix4(part.matrix)
    }
    const { color, metalness, roughness } = part.material, bone = bones.indexOf(node), fill = (...values: number[]) => Array.from({ length: n }, () => values).flat()
    piece.setAttribute('color', new Float32BufferAttribute(fill(color.r, color.g, color.b), 3))
    piece.setAttribute('finish', new Float32BufferAttribute(fill(metalness, roughness), 2))
    piece.setAttribute('skinIndex', new Uint16BufferAttribute(fill(bone, 0, 0, 0), 4))
    piece.setAttribute('skinWeight', new Float32BufferAttribute(fill(1, 0, 0, 0), 4))
    // A node that is also a bone keeps turning, but is no longer drawn.
    if (own) part.visible = false
    else node.remove(part)
    return piece
  })
  const whole = new SkinnedMesh(mergeGeometries(pieces), enamel())
  whole.bind(new Skeleton(bones as Bone[], bones.map(() => new Matrix4())), new Matrix4())
  whole.castShadow = whole.receiveShadow = true
  // It is always in sight, wherever its nodes have gone.
  whole.frustumCulled = false
  whole.name = 'welded'
  return whole
}
