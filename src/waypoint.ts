import * as T from 'three'
import type { Mission, Order, POI, Terrain } from './core/contracts'

export function destination(mission: Mission, orders: readonly Order[], places: readonly POI[]) {
  if (mission.phase !== 'pickup' && mission.phase !== 'delivery') return
  const order = orders.find(item => item.id === mission.orderId)
  if (!order) return
  const id = mission.phase === 'pickup' ? order.pickupId : order.destinationId
  return places.find(place => place.id === id)
}

// Pin over the street and a painted ring showing the interaction radius.
export function createWaypoint(ground?: Pick<Terrain, 'height'>) {
  const root = new T.Group()
  const coral = new T.MeshBasicMaterial({ color: 0xff6245 })
  const cream = new T.MeshBasicMaterial({ color: 0xfff8d9 })
  const ring = new T.Mesh(new T.RingGeometry(.965, 1, 64), cream)
  const circle = ring.geometry.attributes.position!.clone()
  ring.rotation.x = -Math.PI / 2
  ring.position.y = .06
  const pin = new T.Group()
  const top = new T.Mesh(new T.IcosahedronGeometry(.47, 1), coral)
  const tip = new T.Mesh(new T.ConeGeometry(.405, .75, 8), coral)
  tip.rotation.x = Math.PI
  tip.position.y = -.605
  const dot = new T.Mesh(new T.SphereGeometry(.21, 12, 8), cream)
  dot.position.z = .4
  pin.add(top, tip, dot)
  root.add(ring, pin)
  root.visible = false
  return {
    root,
    target(place?: POI) {
      root.visible = Boolean(place)
      if (!place) return
      const { position, radius } = place
      const y = ground?.height(position) ?? 0
      root.position.set(position.x, y, position.z)
      // Fit both edges of the painted ring to the actual roadside slope.
      const vertices = ring.geometry.attributes.position!
      for (let i = 0; i < circle.count; i++) {
        const x = circle.getX(i) * radius
        const z = -circle.getY(i) * radius
        const elevation = ground?.height({ x: position.x + x, z: position.z + z }) ?? 0
        vertices.setXYZ(i, x, -z, elevation - y)
      }
      vertices.needsUpdate = true
      ring.geometry.computeBoundingSphere()
    },
    face(camera: T.Camera, seconds: number) {
      if (!root.visible) return
      const scale = T.MathUtils.clamp(camera.position.distanceTo(root.position) / 16, .4, 1)
      pin.scale.setScalar(scale)
      pin.position.y = 2.42 + .98 * scale + .1 * Math.sin(seconds * 2)
      pin.rotation.y = Math.atan2(camera.position.x - root.position.x, camera.position.z - root.position.z)
    },
  }
}
