import { InstancedMesh, Plane, Vector3, type Camera, type Object3D } from 'three'

// Hide only scenery between the chase camera and the rider. Leave the ground,
// wheels, shadows and physical obstacles untouched, even with the camera in a wall.
export function riderSightline(root: Object3D) {
  const forward = new Vector3()
  const right = new Vector3()
  const back = new Plane()
  const leftEdge = new Plane()
  const rightEdge = new Plane()
  const planes = [back, leftEdge, rightEdge]
  root.traverse(object => {
    if (!(object instanceof InstancedMesh)) return
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      material.clippingPlanes = planes
      material.clipIntersection = true
    }
  })
  return (camera: Camera, rider: Vector3) => {
    // Narrow the cutaway towards the rider, so fences beside the road stay visible.
    forward.subVectors(rider, camera.position).setY(0).normalize()
    right.set(-forward.z, 0, forward.x)
    back.setFromNormalAndCoplanarPoint(forward, rider)
    back.constant += .2
    leftEdge.setFromNormalAndCoplanarPoint(right, rider)
    rightEdge.setFromNormalAndCoplanarPoint(right.negate(), rider)
    for (const side of [leftEdge, rightEdge]) {
      side.normal.addScaledVector(forward, .38)
      side.constant = -side.normal.dot(rider) - 1.15
      side.normalize()
    }
  }
}
