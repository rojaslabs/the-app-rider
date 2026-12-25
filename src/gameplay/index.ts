import type { Bus } from '../core/bus'
import type { CargoFeedback, Gameplay, GameState, Outcome, POI, StoragePort } from '../core/contracts'
import { isOpen, standing } from '../core/orders'
import { orders } from '../data'
import { validSave } from './storage'

export { createStorage } from './storage'

// Whatever cannot break always arrives as it left.
export const arrival = (cargo?: Pick<CargoFeedback, 'state'>): Outcome => cargo?.state === 'damaged' ? 'rough' : 'perfect'

// `outcome` tells how the load is at the moment of handing it over.
export function createGameplay(bus: Bus, places: readonly POI[], storage: StoragePort, outcome: () => Outcome = arrival): Gameplay {
  const spots = new Map(places.map(place => [place.id, place]))
  for (const { id, pickupId, destinationId, requires } of orders) {
    if (!spots.has(pickupId) || !spots.has(destinationId) || !requires.every(needed => orders.some(order => order.id === needed))) {
      throw new Error(`Invalid references in order ${id}`)
    }
  }

  const saved = storage.load()
  let state: GameState = validSave(saved) ? saved.state : {
    pose: { x: 0, z: 24, yaw: 0, speed: 0 },
    mission: { phase: 'idle' },
    completed: [],
    results: {},
  }

  function commit(patch: Partial<GameState>) {
    state = { ...state, ...patch }
    storage.save({ version: 2, state })
    bus.emit('changed', state)
  }

  return {
    get state() { return state },
    updatePose(pose, load) {
      state = { ...state, pose: { ...pose } }
      // What breaks on the way is still broken after coming back another day.
      const { mission } = state
      if (load === 'rough' && mission.phase === 'delivery' && !mission.rough) commit({ mission: { ...mission, rough: true } })
    },
    dispatch(action) {
      const { mission, pose, completed } = state
      if (action.type === 'accept') {
        const order = orders.find(({ id }) => id === action.orderId)
        if (mission.phase === 'idle' && order && isOpen(order, completed)) commit({ mission: { phase: 'pickup', orderId: order.id } })
        return
      }
      if (mission.phase === 'idle') return
      const order = orders.find(({ id }) => id === mission.orderId)!
      const { position, radius } = spots.get(mission.phase === 'pickup' ? order.pickupId : order.destinationId)!
      if (Math.hypot(pose.x - position.x, pose.z - position.z) > radius) return
      if (mission.phase === 'pickup') {
        commit({ mission: { phase: 'delivery', orderId: order.id } })
      } else if (Math.abs(pose.speed) < standing) {
        const result = mission.rough ? 'rough' : outcome()
        commit({ mission: { phase: 'idle' }, completed: [...completed, order.id], results: { ...state.results, [order.id]: result } })
        bus.emit('delivered', { order, outcome: result })
      }
    },
  }
}
