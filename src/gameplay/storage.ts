import type { Outcome, SaveV2, StoragePort } from '../core/contracts'
import { isOpen } from '../core/orders'
import { orders } from '../data'

const key = 'app-rider'

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Version 1 had days and a single order, delivered without anybody looking at how it arrived. Some of
// those saves are older still: deliveries ended in a conversation, or there was a scooter to choose.
function migrate(value: unknown): unknown {
  if (!record(value) || value.version !== 1 || !record(value.state)) return value
  const { pose, mission, completed } = value.state
  const talking = record(mission) && mission.phase === 'conversation'
  const done: unknown = talking ? [mission.orderId] : completed
  return {
    version: 2,
    state: {
      pose, mission: talking ? { phase: 'idle' } : mission, completed: done,
      results: Array.isArray(done) ? Object.fromEntries(done.map((id): [string, Outcome] => [String(id), 'perfect'])) : undefined,
    },
  }
}

export function validSave(value: unknown): value is SaveV2 {
  if (!record(value) || value.version !== 2 || !record(value.state)) return false
  const { pose, mission, completed, results } = value.state
  if (!record(pose) || ![pose.x, pose.z, pose.speed, pose.yaw].every(Number.isFinite)) return false
  if (!record(mission) || !Array.isArray(completed) || !record(results)) return false
  // Every delivery had to be open when it was made, and left one result.
  const open = (id: unknown, done: readonly string[]) => orders.some(order => order.id === id && isOpen(order, done))
  if (!completed.every((id, i) => open(id, completed.slice(0, i)) && (results[id] === 'perfect' || results[id] === 'rough'))) return false
  if (Object.keys(results).length !== completed.length) return false
  if (mission.phase === 'idle') return !('orderId' in mission)
  if ('rough' in mission && (mission.phase !== 'delivery' || mission.rough !== true)) return false
  return (mission.phase === 'pickup' || mission.phase === 'delivery') && open(mission.orderId, completed)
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
