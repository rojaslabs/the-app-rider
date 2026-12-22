import * as T from 'three'
import type { Mission, Order, POI } from './core/contracts'

export function destination(mission: Mission, orders: readonly Order[], places: readonly POI[]) {
  if (mission.phase !== 'pickup' && mission.phase !== 'delivery') return
  const order = orders.find(item => item.id === mission.orderId)
  if (!order) return
  const id = mission.phase === 'pickup' ? order.pickupId : order.destinationId
  return places.find(place => place.id === id)
}

// Pin over the street and a painted ring showing the interaction radius.
export function createWaypoint() {
  const root = new T.Group()
  const coral = new T.MeshBasicMaterial({ color: 0xff6245 })
  const cream = new T.MeshBasicMaterial({ color: 0xfff8d9 })
  const ring = new T.Mesh(new T.RingGeometry(.965, 1, 64), cream)
  ring.rotation.x = -Math.PI / 2
  ring.position.y = .06
  const pin = new T.Group()
  const top = new T.Mesh(new T.SphereGeometry(.47, 16, 12), coral)
  const tip = new T.Mesh(new T.ConeGeometry(.405, .75, 16), coral)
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
      root.position.set(place.position.x, 0, place.position.z)
      ring.scale.setScalar(place.radius)
    },
    face(camera: T.Camera, seconds: number) {
      if (!root.visible) return
      pin.position.y = 3.4 + .1 * Math.sin(seconds * 2)
      pin.rotation.y = Math.atan2(camera.position.x - root.position.x, camera.position.z - root.position.z)
    },
  }
}
