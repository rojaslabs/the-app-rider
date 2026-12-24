import { test, expect } from 'vitest'
import { Bus } from '../../src/core/bus'

test('entrega solo el evento suscrito hasta la baja', () => {
  const bus = new Bus()
  const orders: string[] = []
  const off = bus.on('action', action => { if (action.type === 'accept') orders.push(action.orderId) })
  bus.emit('collision', { x: 2, z: 0 })
  bus.emit('action', { type: 'accept', orderId: 'a' })
  off()
  bus.emit('action', { type: 'accept', orderId: 'b' })
  expect(orders).toEqual(['a'])
})
