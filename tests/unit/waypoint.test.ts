import { Mesh, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { createWaypoint, destination } from '../../src/waypoint'

test('el marcador sigue los puntos del pedido y se oculta al conversar', () => {
  const orders = [{ id: 'bun', day: 1, title: 'Pan', size: 1, pickupId: 'a',
    destinationId: 'b', neighborId: 'n', dialogueId: 'd' }] as const
  const places = ['a', 'b'].map((id, x) => ({ id, name: id, position: { x, z: 0 }, radius: 4 }))
  const marker = createWaypoint()
  for (const phase of ['pickup', 'delivery', 'conversation'] as const) {
    marker.target(destination({ phase, orderId: 'bun', nodeId: 'start' }, orders, places))
    expect(marker.root.visible).toBe(phase !== 'conversation')
    if (marker.root.visible) expect(marker.root.position.x).toBe(phase === 'pickup' ? 0 : 1)
  }
})

test('los bordes del marcador se ajustan a la cuesta en los dos destinos', () => {
  const ground = { height: ({ x, z }: { x: number, z: number }) => 3 + x * .12 - z * .09 }
  const marker = createWaypoint(ground)
  for (const x of [0, 24]) {
    marker.target({ id: 'poi', name: 'Punto', position: { x, z: -5 }, radius: 4 })
    const [ring] = marker.root.children
    if (!(ring instanceof Mesh)) throw new Error('Missing waypoint ring')
    const positions = ring.geometry.attributes.position
    for (let i = 0; i < positions.count; i++) {
      const p = ring.localToWorld(new Vector3().fromBufferAttribute(positions, i))
      expect(p.y).toBeCloseTo(ground.height(p) + .06)
    }
  }
})
