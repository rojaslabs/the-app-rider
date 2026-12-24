import {
  HalfFloatType, Matrix4, Mesh, PerspectiveCamera, Plane, Vector3, Vector4, WebGLRenderTarget, Color,
  type Camera, type Object3D, type Scene, type WebGLRenderer,
} from 'three'

// Only what stands on this layer is drawn a second time for the lake.
const layer = 1
export function reflected(root: Object3D, wanted: (node: Object3D) => boolean = () => true) {
  root.traverse(node => { if (wanted(node)) node.layers.enable(layer) })
}

// What the lake sees looking up: the scene from the eye mirrored below the surface, at low
// resolution. The sky and the mountains are left out, since the water shader already knows them.
export function createMirror(lake: Mesh, level: number) {
  const target = new WebGLRenderTarget(640, 360, { type: HalfFloatType })
  const eye = new PerspectiveCamera()
  eye.layers.set(layer)
  const uniforms = { mirrorMap: { value: target.texture }, mirrorMatrix: { value: new Matrix4() }, mirrorOn: { value: 0 } }
  const surface = new Plane(), clip = new Vector4(), q = new Vector4(), ahead = new Vector3(), clear = new Color()
  let busy = false

  lake.onBeforeRender = (renderer: WebGLRenderer, scene: Scene, camera: Camera) => {
    if (busy || !(camera instanceof PerspectiveCamera)) return
    const { x, y, z } = camera.position
    if (y <= level) return
    eye.position.set(x, 2 * level - y, z)
    camera.getWorldDirection(ahead)
    eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    eye.up.y *= -1
    eye.lookAt(x + ahead.x, eye.position.y - ahead.y, z + ahead.z)
    eye.updateMatrixWorld()
    eye.projectionMatrix.copy(camera.projectionMatrix)
    uniforms.mirrorMatrix.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1)
      .multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
    // Move the near plane to the surface, so nothing under the water gets into the picture.
    surface.setFromNormalAndCoplanarPoint(new Vector3(0, 1, 0), new Vector3(0, level, 0)).applyMatrix4(eye.matrixWorldInverse)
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
    busy = true
    renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false
    renderer.setRenderTarget(target)
    renderer.setClearColor(0x000000, 0)
    renderer.clear()
    renderer.render(scene, eye)
    renderer.setRenderTarget(before)
    renderer.setClearColor(clear, alpha)
    renderer.shadowMap.autoUpdate = shadows
    renderer.shadowMap.needsUpdate = pending
    busy = false
    uniforms.mirrorOn.value = 1
  }
  return uniforms
}
