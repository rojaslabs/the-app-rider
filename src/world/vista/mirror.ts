import {
  Color, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget,
  type Camera, type Object3D, type Scene, type WebGLRenderer,
} from 'three'

// Only what stands on one of these layers is drawn a second time for the water.
export const lakeLayer = 1, puddleLayer = 2, pondLayer = 3
export function reflected(root: Object3D, wanted: (node: Object3D) => boolean = () => true, layer = lakeLayer) {
  root.traverse(node => { if (wanted(node)) node.layers.enable(layer) })
}

// What level water sees looking up: the scene from the eye mirrored below its surface, at low
// resolution. The sky is left out, since the shaders that use the picture already know it.
export function createEye(layer: number, width: number, height: number, { reach = Infinity, soft = false, turn = 0 } = {}) {
  const target = new WebGLRenderTarget(width, height, { type: HalfFloatType })
  if (soft) {
    // Smaller and smaller copies, for the blurred reflections of a rough surface.
    target.texture.generateMipmaps = true
    target.texture.minFilter = LinearMipmapLinearFilter
    target.texture.magFilter = LinearFilter
  }
  const eye = new PerspectiveCamera()
  eye.layers.set(layer)
  const matrix = new Matrix4()
  const surface = new Plane(), clip = new Vector4(), q = new Vector4(), ahead = new Vector3(), clear = new Color(), up = new Vector3(0, 1, 0), spot = new Vector3()
  const taken = new Matrix4(), from = new Vector3(), shift = new Matrix4()
  let busy = false, seen = false, count = turn

  // Returns whether there is a new picture.
  function look(renderer: WebGLRenderer, scene: Scene, camera: Camera, level: number) {
    if (busy || !(camera instanceof PerspectiveCamera)) return false
    const { x, y, z } = camera.position
    if (y <= level) return seen = false
    // One picture out of three frames is enough, and those of two waters take turns. In between, the
    // last one travels along with the camera: what rides with it stays still, and the rest is far.
    if (seen && count++ % 3) {
      matrix.multiplyMatrices(taken, shift.makeTranslation(from.x - x, from.y - 2 * level + y, from.z - z))
      return true
    }
    from.set(x, 2 * level - y, z)
    eye.position.copy(from)
    camera.getWorldDirection(ahead)
    eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    eye.up.y *= -1
    eye.lookAt(x + ahead.x, eye.position.y - ahead.y, z + ahead.z)
    eye.updateMatrixWorld()
    if (reach < camera.far) {
      Object.assign(eye, { fov: camera.fov, aspect: camera.aspect, near: camera.near, far: reach })
      eye.updateProjectionMatrix()
    } else eye.projectionMatrix.copy(camera.projectionMatrix)
    matrix.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1)
      .multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
    taken.copy(matrix)
    // Move the near plane to the surface, so nothing under the water gets into the picture.
    surface.setFromNormalAndCoplanarPoint(up, spot.set(0, level, 0)).applyMatrix4(eye.matrixWorldInverse)
    clip.set(surface.normal.x, surface.normal.y, surface.normal.z, surface.constant)
    const e = eye.projectionMatrix.elements
    q.set((Math.sign(clip.x) + e[8]!) / e[0]!, (Math.sign(clip.y) + e[9]!) / e[5]!, -1, (1 + e[10]!) / e[14]!)
    clip.multiplyScalar(2 / clip.dot(q))
    e[2] = clip.x
    e[6] = clip.y
    e[10] = clip.z + 1
    e[14] = clip.w

    const before = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate, pending = renderer.shadowMap.needsUpdate
    const alpha = renderer.getClearAlpha()
    renderer.getClearColor(clear)
    const { background } = scene
    busy = true
    scene.background = null
    renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false
    renderer.setRenderTarget(target)
    renderer.setClearColor(0x000000, 0)
    renderer.clear()
    renderer.render(scene, eye)
    renderer.setRenderTarget(before)
    renderer.setClearColor(clear, alpha)
    renderer.shadowMap.autoUpdate = shadows
    renderer.shadowMap.needsUpdate = pending
    scene.background = background
    busy = false
    return seen = true
  }
  return { texture: target.texture, matrix, look }
}

export function createMirror(lake: Mesh, level: number, near: (eye: Vector3) => boolean, layer = lakeLayer) {
  const { texture, matrix, look } = createEye(layer, 640, 360, { reach: 520 })
  const uniforms = { mirrorMap: { value: texture }, mirrorMatrix: { value: matrix }, mirrorOn: { value: 0 } }
  lake.onBeforeRender = (renderer: WebGLRenderer, scene: Scene, camera: Camera) => {
    if (camera.layers.mask !== 1) return
    if (!near(camera.position)) uniforms.mirrorOn.value = 0
    else if (look(renderer, scene, camera, level)) uniforms.mirrorOn.value = 1
  }
  return uniforms
}
