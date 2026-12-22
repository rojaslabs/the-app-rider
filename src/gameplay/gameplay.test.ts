import { afterEach, expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import { createGameplay, createStorage } from './index'

const places = [
  { id: 'bakery', name: 'Miga', position: { x: 0, z: 6 }, radius: 4 },
  { id: 'pier', name: 'Pier', position: { x: 24, z: -24 }, radius: 4 },
]
afterEach(() => { vi.unstubAllGlobals() })

it.each([
  ['bike', 0, 'name', 2],
  ['motorbike', 1, 'glasses', 1],
] as const)('finishes once with %s across reloads', (vehicle, index, nodeId, score) => {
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
  expect(game.state.completed).toEqual([])
  game.dispatch({ type: 'interact' })
  game.dispatch({ type: 'choose', index: -1 })
  game.dispatch({ type: 'choose', index })
  game = reload()
  expect(game.state.mission).toMatchObject({ phase: 'conversation', nodeId })
  expect(game.state.affinity).toEqual({ ines: score })
  game.dispatch({ type: 'choose', index: 0 })
  game = reload()
  game.dispatch(accept)
  game.dispatch({ type: 'nextDay' })
  expect(game.state).toMatchObject({
    day: 1, mission: { phase: 'idle' }, completed: ['rolls'], affinity: { ines: score },
  })
  expect(changed).toHaveBeenCalledTimes(4)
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
      { mission: { phase: 'conversation', orderId: 'rolls', nodeId: 'constructor' } },
      { affinity: { ines: 42 } },
    ].map(patch => JSON.stringify({ ...snapshot, state: { ...state, ...patch } })),
  ]) {
    vi.stubGlobal('localStorage', { getItem: () => raw })
    expect(storage.load()).toBeNull()
  }
})

it('continues when browser storage is blocked', () => {
  const blocked = () => { throw new Error('blocked') }
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
  const game = createGameplay(new Bus(), places, createStorage())
  game.dispatch({ type: 'accept', orderId: 'rolls' })
  expect(game.state.mission.phase).toBe('pickup')
})
