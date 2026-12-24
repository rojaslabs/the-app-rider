import type { Point } from '../core/contracts'
import type { Discovery } from '../data/discoveries'

const key = 'app-rider-lugares'

// Remembers which places have been visited, apart from the delivery save.
export function createDiscoveries(all: readonly Discovery[], store: Pick<Storage, 'getItem' | 'setItem'> | undefined = globalThis.localStorage) {
  const found = new Set<string>()
  try {
    const known: unknown = JSON.parse(store?.getItem(key) ?? '[]')
    if (Array.isArray(known)) for (const { id } of all) if (known.includes(id)) found.add(id)
  } catch { /* Un registro dañado solo reinicia los lugares. */ }
  return {
    all, found: found as ReadonlySet<string>,
    // The place reached for the first time, if any.
    visit(p: Point) {
      const place = all.find(({ id, x, z, radius }) => !found.has(id) && Math.hypot(p.x - x, p.z - z) < radius)
      if (!place) return
      found.add(place.id)
      try { store?.setItem(key, JSON.stringify([...found])) } catch { /* Sin espacio: vale solo para esta sesión. */ }
      return place
    },
  }
}
