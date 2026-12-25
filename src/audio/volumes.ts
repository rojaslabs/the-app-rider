const key = 'app-rider-volumen'

// How loud the ride and its surroundings are, from 0 to 1, as chosen in the menu.
export type Volumes = { effects: number, ambience: number }
export const usual = .7
// The ear needs more than twice the power to hear something twice as loud. At the usual volume nothing changes.
export const loudness = (volume: number) => (volume / usual) ** 2

const storage = () => { try { return globalThis.localStorage } catch { return undefined } }
const valid = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1

// Remembers both volumes on this device, apart from the save.
export function createVolumes(store: Pick<Storage, 'getItem' | 'setItem'> | undefined = storage()) {
  const now: Volumes = { effects: usual, ambience: usual }
  try {
    const known: unknown = JSON.parse(store?.getItem(key) ?? '{}')
    if (typeof known === 'object' && known) for (const name of ['effects', 'ambience'] as const) {
      const value = (known as Record<string, unknown>)[name]
      if (valid(value)) now[name] = value
    }
  } catch { /* A damaged record only brings the usual volumes back. */ }
  return {
    now: now as Readonly<Volumes>,
    set(name: keyof Volumes, value: number) {
      if (!valid(value)) return
      now[name] = value
      try { store?.setItem(key, JSON.stringify(now)) } catch { /* No room: it holds for this session only. */ }
    },
  }
}
