import { afterEach, expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import { createGameplay, createStorage } from './index'

const places = [
  { id: 'bakery', name: 'Miga', position: { x: 0, z: 6 }, radius: 4 },
  { id: 'pier', name: 'Pier', position: { x: 24, z: -24 }, radius: 4 },
]
afterEach(() => { vi.unstubAllGlobals() })

it.each(['bike', 'motorbike'] as const)('finishes once with %s across reloads', vehicle => {
  const memory = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: memory.get.bind(memory), setItem: memory.set.bind(memory) })
  const bus = new Bus()
  const changed = vi.fn()
  const delivered = vi.fn()
  bus.on('changed', changed)
  bus.on('delivered', delivered)
  const reload = () => createGameplay(bus, places, createStorage())
  let game = reload()
  expect(game.state.pose).toEqual({ x: 0, z: 24, speed: 0, yaw: 0 })
  game.dispatch({ type: 'accept', orderId: 'invalid' })
  game.dispatch({ type: 'vehicle', vehicle })
  const accept = { type: 'accept', orderId: 'rolls' } as const
  game.dispatch(accept)
  expect(memory.has('app-rider')).toBe(true)
  game = reload()
  changed.mockClear()
  game.dispatch({ type: 'vehicle', vehicle: vehicle === 'bike' ? 'motorbike' : 'bike' })
  const interact = (x: number, z: number) => {
    game.updatePose({ x, z, yaw: 0, speed: 0 })
    game.dispatch({ type: 'interact' })
  }
  interact(0, 10.01)
  expect(changed).not.toHaveBeenCalled()
  expect(game.state.vehicle).toBe(vehicle)
  interact(0, 10)
  game = reload()
  interact(28, -23)
  expect(game.state.mission.phase).toBe('delivery')
  interact(24, -24)
  game = reload()
  game.dispatch({ type: 'interact' })
  game.dispatch(accept)
  game.dispatch({ type: 'nextDay' })
  expect(game.state).toMatchObject({
    day: 1, mission: { phase: 'idle' }, completed: ['rolls'],
  })
  expect(changed).toHaveBeenCalledTimes(2)
  expect(delivered).toHaveBeenCalledTimes(1)
})

it('rejects corrupt, incompatible and unreachable snapshots', () => {
  const storage = createStorage()
  const state = createGameplay(new Bus(), places, { load: () => null, save: vi.fn() }).state
  const snapshot = { version: 1, state }
  for (const raw of [
    '{', 'null', JSON.stringify({ version: 2, state }),
    ...[
      { pose: {} }, { day: 2 }, { vehicle: 'car' }, { completed: ['rolls', 'rolls'] },
      { mission: { phase: 'pickup', orderId: 'missing' } },
      { mission: { phase: 'conversation', orderId: 'missing', nodeId: 'bird' } },
    ].map(patch => JSON.stringify({ ...snapshot, state: { ...state, ...patch } })),
  ]) {
    vi.stubGlobal('localStorage', { getItem: () => raw })
    expect(storage.load()).toBeNull()
  }
})

it('keeps the progress of saves made when deliveries ended in a conversation', () => {
  const base = { day: 1, vehicle: 'bike', pose: { x: 24, z: -24, yaw: 0, speed: 0 } }
  const load = (state: object) => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ version: 1, state: { ...base, ...state } }) })
    return createStorage().load()?.state
  }
  const done = { ...base, mission: { phase: 'idle' }, completed: ['rolls'] }
  expect(load({ mission: { phase: 'idle' }, completed: ['rolls'], affinity: { ines: 2 } })).toEqual(done)
  expect(load({ mission: { phase: 'conversation', orderId: 'rolls', nodeId: 'name' }, completed: [], affinity: { ines: 2 } }))
    .toEqual(done)
})

it('continues when browser storage is blocked', () => {
  const blocked = () => { throw new Error('blocked') }
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
  const game = createGameplay(new Bus(), places, createStorage())
  game.dispatch({ type: 'accept', orderId: 'rolls' })
  expect(game.state.mission.phase).toBe('pickup')
})
