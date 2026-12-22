import type { Events } from './contracts'

export class Bus {
  private listeners: { [K in keyof Events]: Set<(payload: Events[K]) => void> } = {
    action: new Set(), changed: new Set(), collision: new Set(),
    delivered: new Set(), dayEnd: new Set(),
  }

  on<K extends keyof Events>(key: K, listener: (payload: Events[K]) => void) {
    const group = this.listeners[key]
    group.add(listener)
    return () => group.delete(listener)
  }

  emit<K extends keyof Events>(key: K, payload: Events[K]) {
    this.listeners[key].forEach(listener => listener(payload))
  }
}
