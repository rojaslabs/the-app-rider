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
