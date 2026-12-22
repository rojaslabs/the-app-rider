import { test, expect } from 'vitest'
import { Bus } from '../../src/core/bus'

test('entrega solo el evento suscrito hasta la baja', () => {
  const bus = new Bus()
  const days: number[] = []
  const off = bus.on('dayEnd', day => days.push(day))
  bus.emit('collision', { x: 2, z: 0 })
  bus.emit('dayEnd', 1)
  off()
  bus.emit('dayEnd', 2)
  expect(days).toEqual([1])
})
