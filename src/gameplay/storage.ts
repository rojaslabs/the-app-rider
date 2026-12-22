import type { SaveV1, StoragePort } from '../core/contracts'
import { dialogues, orders } from '../data'

const key = 'app-rider'

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function validSave(value: unknown): value is SaveV1 {
  if (!record(value) || value.version !== 1 || !record(value.state)) return false
  const { day, vehicle, pose, mission, completed, affinity } = value.state
  if (day !== 1 || (vehicle !== 'bike' && vehicle !== 'motorbike')) return false
  if (!record(pose) || ![pose.x, pose.z, pose.speed, pose.yaw].every(Number.isFinite)) return false
  if (!record(mission) || !Array.isArray(completed) || !record(affinity)) return false

  const order = orders[0]
  const dialogue = dialogues.find(item => item.id === order?.dialogueId)
  if (!order || !dialogue) return false
  const fresh = Object.keys(affinity).length === 0
  const done = completed.length === 1 && completed[0] === order.id
  if (mission.phase === 'idle') {
    if ('orderId' in mission || 'nodeId' in mission) return false
    if (!done) return completed.length === 0 && fresh
  } else {
    if (completed.length || mission.orderId !== order.id) return false
    if (mission.phase === 'pickup' || mission.phase === 'delivery') {
      return fresh && !('nodeId' in mission)
    }
    if (mission.phase !== 'conversation') return false
    if (mission.nodeId === dialogue.start) return fresh
  }

  // Only scores reachable through the two-step pier conversation are valid.
  if (Object.keys(affinity).length !== 1) return false
  const score = affinity[order.neighborId]
  return dialogue.nodes[dialogue.start]?.choices.some(choice => {
    if (!choice.next) return false
    if (!done) return mission.nodeId === choice.next && score === choice.affinity
    return dialogue.nodes[choice.next]?.choices.some(end =>
      end.next === null && score === choice.affinity + end.affinity)
  }) ?? false
}

export function createStorage(): StoragePort {
  return {
    load() {
      try {
        const raw = globalThis.localStorage.getItem(key)
        const snapshot: unknown = raw && JSON.parse(raw)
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
