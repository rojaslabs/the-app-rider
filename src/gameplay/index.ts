import type { Bus } from '../core/bus'
import type { Gameplay, GameState, POI, StoragePort } from '../core/contracts'
import { dialogues, neighbors, orders } from '../data'
import { validSave } from './storage'

export { createStorage } from './storage'

export function createGameplay(bus: Bus, places: readonly POI[], storage: StoragePort): Gameplay {
  const order = orders[0]
  const dialogue = dialogues.find(item => item.id === order?.dialogueId)
  const pickup = places.find(place => place.id === order?.pickupId)
  const destination = places.find(place => place.id === order?.destinationId)
  if (!order || !pickup || !destination || !dialogue || !neighbors.some(n => n.id === order.neighborId)
    || !Object.hasOwn(dialogue.nodes, dialogue.start)
    || Object.values(dialogue.nodes).some(node => node.choices.some(choice =>
      choice.next !== null && !Object.hasOwn(dialogue.nodes, choice.next)))) {
    throw new Error('Invalid day-one order references')
  }

  const saved = storage.load()
  let state: GameState = validSave(saved) ? saved.state : {
    day: 1,
    vehicle: 'bike',
    pose: { x: 0, z: 24, yaw: 0, speed: 0 },
    mission: { phase: 'idle' },
    completed: [],
    affinity: {},
  }

  function commit(patch: Partial<GameState>) {
    state = { ...state, ...patch }
    storage.save({ version: 1, state })
    bus.emit('changed', state)
  }

  return {
    get state() { return state },
    updatePose(pose) {
      state = { ...state, pose: { ...pose } }
    },
    dispatch(action) {
      const { mission, affinity } = state
      const orderId = order.id
      switch (action.type) {
        case 'vehicle':
          if (mission.phase === 'idle' && action.vehicle !== state.vehicle) {
            commit({ vehicle: action.vehicle })
          }
          return
        case 'accept':
          if (mission.phase === 'idle' && action.orderId === orderId && !state.completed.includes(orderId)) {
            commit({ mission: { phase: 'pickup', orderId } })
          }
          return
        case 'interact': {
          if (mission.phase !== 'pickup' && mission.phase !== 'delivery') return
          const { position, radius } = mission.phase === 'pickup' ? pickup : destination
          if (Math.hypot(state.pose.x - position.x, state.pose.z - position.z) > radius) return
          if (mission.phase === 'pickup') {
            commit({ mission: { phase: 'delivery', orderId } })
          } else {
            commit({ mission: { phase: 'conversation', orderId, nodeId: dialogue.start } })
            bus.emit('delivered', order)
          }
          return
        }
        case 'choose': {
          if (mission.phase !== 'conversation' || !Number.isInteger(action.index)) return
          const choice = dialogue.nodes[mission.nodeId]?.choices[action.index]
          if (!choice) return
          const id = order.neighborId
          const relationship = { ...affinity, [id]: (affinity[id] ?? 0) + choice.affinity }
          if (choice.next === null) {
            commit({ affinity: relationship, mission: { phase: 'idle' }, completed: [...state.completed, orderId] })
          } else {
            commit({ affinity: relationship, mission: { ...mission, nodeId: choice.next } })
          }
          return
        }
        case 'nextDay':
          return
      }
    },
  }
}
