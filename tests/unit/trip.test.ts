import { expect, test } from 'vitest'
import { Scene } from 'three'
import { Bus } from '../../src/core/bus'
import { createWorld } from '../../src/world'
import { createDriver } from '../../src/vehicles'
import { createGameplay } from '../../src/gameplay'
import { orders } from '../../src/data'
import { destination } from '../../src/waypoint'
import type { Pose, SaveV1 } from '../../src/core/contracts'

const world = createWorld(new Scene())
test.each(['bike', 'motorbike'] as const)('pedido en calles de Villa Junco con %s', vehicle => {
  const bus = new Bus()
  let snapshot: SaveV1 | null = null
  const storage = { load: () => snapshot, save: (value: SaveV1) => { snapshot = value } }
  const game = createGameplay(bus, world.places, storage)
  bus.on('action', action => game.dispatch(action))
  bus.emit('action', { type: 'vehicle', vehicle })
  bus.emit('action', { type: 'accept', orderId: orders[0]!.id })
  const driver = createDriver(game.state.vehicle, game.state.pose, bus)
  const tick = (throttle = 0, steer = 0, brake = false) => {
    game.updatePose(driver.step(.02, { throttle, steer, brake }, world))
  }
  function ride(until: (pose: Pose) => boolean) {
    for (let i = 0; i < 400 && !until(game.state.pose); i++) tick(1)
    for (let i = 0; i < 50; i++) tick(0, 0, true)
    expect(game.state.pose.speed).toBe(0)
  }
  const stop = vehicle === 'bike' ? 1.5 : 4.5
  const target = () => destination(game.state.mission, orders, world.places)
  expect(target()?.id).toBe('bakery')
  ride(p => p.z <= 6 + stop)
  bus.emit('action', { type: 'interact' })
  expect(target()?.id).toBe('pier')
  ride(p => p.z <= -24 + stop)
  for (let i = 0; i < 32; i++) tick(0, 1)
  ride(p => p.x >= 24 - stop)
  bus.emit('action', { type: 'interact' })
  expect(game.state.mission.phase).toBe('conversation')
  bus.emit('action', { type: 'choose', index: vehicle === 'bike' ? 0 : 1 })
  bus.emit('action', { type: 'choose', index: 0 })
  const restored = createGameplay(new Bus(), world.places, storage)
  expect(restored.state.completed).toEqual(['rolls'])
  expect(restored.state.affinity.ines).toBe(vehicle === 'bike' ? 2 : 1)
  expect(restored.state.vehicle).toBe(vehicle)
})
