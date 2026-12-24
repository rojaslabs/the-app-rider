import type { SaveV1, StoragePort } from '../core/contracts'
import { orders } from '../data'

const key = 'app-rider'

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Saves from when deliveries ended in a conversation keep their progress.
function migrate(value: unknown): unknown {
  if (!record(value) || !record(value.state)) return value
  const state = { ...value.state }
  delete state.affinity
  if (record(state.mission) && state.mission.phase === 'conversation') {
    state.completed = [state.mission.orderId]
    state.mission = { phase: 'idle' }
  }
  return { ...value, state }
}

export function validSave(value: unknown): value is SaveV1 {
  if (!record(value) || value.version !== 1 || !record(value.state)) return false
  const { day, vehicle, pose, mission, completed } = value.state
  if (day !== 1 || (vehicle !== 'bike' && vehicle !== 'motorbike')) return false
  if (!record(pose) || ![pose.x, pose.z, pose.speed, pose.yaw].every(Number.isFinite)) return false
  if (!record(mission) || !Array.isArray(completed)) return false

  const order = orders[0]
  if (!order) return false
  if (mission.phase === 'idle') {
    return !('orderId' in mission) && (!completed.length || (completed.length === 1 && completed[0] === order.id))
  }
  return (mission.phase === 'pickup' || mission.phase === 'delivery')
    && !completed.length && mission.orderId === order.id
}

export function createStorage(): StoragePort {
  return {
    load() {
      try {
        const raw = globalThis.localStorage.getItem(key)
        const snapshot = migrate(raw && JSON.parse(raw))
        return validSave(snapshot) ? snapshot : null
      } catch {
        return null
      }
    },
    save(snapshot) {
      try {
        globalThis.localStorage.setItem(key, JSON.stringify(snapshot))
      } catch {
        // Private browsing or a full quota must not interrupt the ride.
      }
    },
  }
}
