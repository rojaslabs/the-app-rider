import { afterEach, expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import type { GameState, Order, Outcome } from '../core/contracts'
import { isOpen } from '../core/orders'
import { orders } from '../data'
import { cargoList } from '../data/cargo'
import { people } from '../data/people'
import { arrival, createGameplay, createStorage } from './index'

// Every place the orders mention, forty metres apart.
const places = [...new Set(orders.flatMap(o => [o.pickupId, o.destinationId]))]
  .map((id, i) => ({ id, name: id, position: { x: i * 40, z: 6 }, radius: 4 }))
const at = (id: string) => places.find(p => p.id === id)!.position

function browser(text?: string) {
  const memory = new Map<string, string>(text === undefined ? [] : [['app-rider', text]])
  vi.stubGlobal('localStorage', { getItem: (key: string) => memory.get(key) ?? null, setItem: memory.set.bind(memory) })
  return memory
}
function start(outcome?: () => Outcome) {
  const bus = new Bus(), delivered = vi.fn<(result: { order: Order, outcome: Outcome }) => void>(), changed = vi.fn()
  bus.on('delivered', delivered)
  bus.on('changed', changed)
  const game = createGameplay(bus, places, createStorage(), outcome)
  const go = (p: { x: number, z: number }, speed = 0) => {
    game.updatePose({ ...p, yaw: 0, speed })
    game.dispatch({ type: 'interact' })
  }
  return { game, go, delivered, changed, accept: (orderId: string) => game.dispatch({ type: 'accept', orderId }) }
}
const open = ({ completed }: GameState) => orders.filter(order => isOpen(order, completed)).map(order => order.id)
afterEach(() => { vi.unstubAllGlobals() })

it('describes every order completely, in short texts', () => {
  expect(orders.map(o => o.id)).toEqual(['rolls', 'flour', 'cake', 'lamps'])
  expect(orders.map(o => o.cargo)).toEqual(['normal', 'heavy', 'delicate', 'tall'])
  for (const order of orders) {
    expect(people[order.person], order.person).toBeDefined()
    expect(cargoList.some(o => o.id === order.cargo)).toBe(true)
    // Nothing can wait for itself.
    for (const id of order.requires) expect(orders.findIndex(o => o.id === id)).toBeLessThan(orders.indexOf(order))
    for (const text of [order.message, order.reactions.perfect, order.reactions.rough, order.after ?? '-']) {
      expect(text.length, text).toBeGreaterThan(0)
      expect(text.length, text).toBeLessThanOrEqual(90)
    }
  }
})

it('opens an order only after everything it requires', () => {
  browser()
  const { game, go, accept } = start()
  expect(game.state).toEqual({ pose: { x: 0, z: 24, speed: 0, yaw: 0 }, mission: { phase: 'idle' }, completed: [], results: {} })
  for (const [i, order] of orders.entries()) {
    expect(open(game.state)).toEqual([order.id])
    for (const other of [...orders.filter(o => o !== order).map(o => o.id), 'missing']) accept(other)
    expect(game.state.mission).toEqual({ phase: 'idle' })
    accept(order.id)
    expect(game.state.mission).toEqual({ phase: 'pickup', orderId: order.id })
    // One at a time: a second one has to wait.
    for (const { id } of orders) accept(id)
    expect(game.state.mission).toEqual({ phase: 'pickup', orderId: order.id })
    go(at(order.pickupId))
    go(at(order.destinationId))
    expect(game.state.completed).toHaveLength(i + 1)
  }
  expect(open(game.state)).toEqual([])
})

it('completes the whole chain whatever the results, reloading at every phase', () => {
  for (let mask = 0; mask < 2 ** orders.length; mask++) {
    browser()
    const wanted = orders.map((_, i): Outcome => mask >> i & 1 ? 'rough' : 'perfect')
    orders.forEach((order, i) => {
      start().accept(order.id)
      const picking = start()
      expect(picking.game.state.mission).toEqual({ phase: 'pickup', orderId: order.id })
      picking.go(at(order.pickupId))
      const carrying = start(() => wanted[i]!)
      expect(carrying.game.state.mission).toEqual({ phase: 'delivery', orderId: order.id })
      expect(carrying.game.state.pose).toEqual({ ...at(order.pickupId), yaw: 0, speed: 0 })
      carrying.go(at(order.destinationId))
      expect(carrying.delivered).toHaveBeenCalledExactlyOnceWith({ order, outcome: wanted[i] })
      // Asking twice, or coming back later, delivers nothing else.
      carrying.go(at(order.destinationId))
      expect(carrying.delivered).toHaveBeenCalledTimes(1)
    })
    const { state } = start().game
    expect(state.completed).toEqual(orders.map(o => o.id))
    expect(state.results).toEqual(Object.fromEntries(orders.map((o, i) => [o.id, wanted[i]])))
  }
})

it('hands things over within the circle, and only once stopped', () => {
  browser()
  const { game, go, accept, changed } = start(), { x, z } = at('pier')
  accept('rolls')
  changed.mockClear()
  go({ x: at('bakery').x, z: 10.01 })
  expect(changed).not.toHaveBeenCalled()
  go({ x: at('bakery').x, z: 10 }, 6)
  expect(game.state.mission.phase).toBe('delivery')
  go({ x: x + 4.01, z })
  go({ x, z }, 2)
  go({ x, z }, -1)
  expect(game.state.mission.phase).toBe('delivery')
  go({ x, z }, .2)
  expect(game.state.completed).toEqual(['rolls'])
})

it('calls rough only what arrived broken', () => {
  expect(arrival()).toBe('perfect')
  expect(arrival({ state: 'damaged' })).toBe('rough')
  for (const state of ['carried', 'intact', 'risky', 'wild', 'tight', 'steady'] as const) expect(arrival({ state })).toBe('perfect')
})

it('remembers what broke on the way, until it is handed over', () => {
  browser()
  const { game, go, accept, changed } = start(), pose = { x: 3, z: 9, yaw: 0, speed: 4 }
  accept('rolls')
  // Not before picking it up.
  game.updatePose(pose, 'rough')
  expect(game.state.mission).toEqual({ phase: 'pickup', orderId: 'rolls' })
  go(at('bakery'))
  game.updatePose(pose, 'perfect')
  expect(game.state.mission).toEqual({ phase: 'delivery', orderId: 'rolls' })
  changed.mockClear()
  for (let i = 0; i < 9; i++) game.updatePose(pose, 'rough')
  expect(changed).toHaveBeenCalledTimes(1)
  const later = start()
  expect(later.game.state).toMatchObject({ pose, mission: { phase: 'delivery', orderId: 'rolls', rough: true } })
  later.go(at('pier'))
  expect(later.game.state).toMatchObject({ mission: { phase: 'idle' }, results: { rolls: 'rough' } })
  later.accept('flour')
  expect(later.game.state.mission).toEqual({ phase: 'pickup', orderId: 'flour' })
})

it('starts over from any damaged, unknown or impossible save', () => {
  const pose = { x: 4, z: 5, yaw: 1, speed: 0 }, state = { pose, mission: { phase: 'idle' }, completed: ['rolls'], results: { rolls: 'perfect' } }
  const load = (snapshot: unknown) => {
    browser(typeof snapshot === 'string' ? snapshot : JSON.stringify(snapshot))
    return createStorage().load()
  }
  expect(load({ version: 2, state })?.state).toEqual(state)
  for (const bad of [
    '', '{', 'null', '[]', { version: 3, state }, { version: 1 }, { version: 2 }, { version: 1, state: {} },
    ...[
      { pose: {} }, { pose: { ...pose, x: null } }, { completed: ['rolls', 'rolls'] }, { completed: 'rolls' }, { results: undefined }, { results: {} }, { results: { rolls: 'great' } },
      { results: { rolls: 'perfect', cake: 'perfect' } },
      { completed: ['flour'], results: { flour: 'perfect' } }, { completed: ['missing'], results: { missing: 'perfect' } },
      { mission: { phase: 'pickup', orderId: 'missing' } }, { mission: { phase: 'pickup', orderId: 'rolls' } }, { mission: { phase: 'delivery', orderId: 'cake' } },
      { mission: { phase: 'pickup', orderId: 'flour', rough: true } }, { mission: { phase: 'delivery', orderId: 'flour', rough: false } },
      { mission: { phase: 'dayEnd' } }, { mission: { phase: 'idle', orderId: 'flour' } }, { mission: null },
    ].map(patch => ({ version: 2, state: { ...state, ...patch } })),
  ]) {
    expect(load(bad), JSON.stringify(bad)).toBeNull()
    expect(start().game.state.completed).toEqual([])
  }
})

it('moves saves of version 1 on without losing the order or the position', () => {
  const pose = { x: 24, z: -24, yaw: 0, speed: 0 }
  const load = (state: object) => {
    const memory = browser(JSON.stringify({ version: 1, state: { day: 1, pose, ...state } })), session = start()
    return { ...session, memory, state: session.game.state }
  }
  const idle = { phase: 'idle' }, fresh = { pose, mission: idle, completed: [], results: {} }, done = { ...fresh, completed: ['rolls'], results: { rolls: 'perfect' } }
  expect(load({ mission: idle, completed: [] }).state).toEqual(fresh)
  for (const phase of ['pickup', 'delivery']) {
    const mission = { phase, orderId: 'rolls' }
    expect(load({ mission, completed: [] }).state).toEqual({ ...fresh, mission })
  }
  const { state, memory, accept } = load({ mission: idle, completed: ['rolls'] })
  expect(state).toEqual(done)
  // The next order is waiting, and from here on it is saved as version 2.
  accept('flour')
  expect(JSON.parse(memory.get('app-rider')!)).toEqual({ version: 2, state: { ...done, mission: { phase: 'pickup', orderId: 'flour' } } })
  // Older still: deliveries used to end in a conversation, and there was a scooter.
  expect(load({ mission: idle, completed: ['rolls'], affinity: { ines: 2 } }).state).toEqual(done)
  expect(load({ mission: { phase: 'conversation', orderId: 'rolls', nodeId: 'name' }, completed: [], affinity: { ines: 2 } }).state).toEqual(done)
  expect(load({ vehicle: 'motorbike', mission: idle, completed: ['rolls'] }).state).toEqual(done)
})

it('continues when browser storage is blocked', () => {
  const blocked = () => { throw new Error('blocked') }
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
  const { game, accept } = start()
  accept('rolls')
  expect(game.state.mission.phase).toBe('pickup')
})
