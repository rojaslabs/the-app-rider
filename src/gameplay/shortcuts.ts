import type { Point, Pose } from '../core/contracts'

const key = 'app-rider-atajos'

// Values to tune while playing.
export const breaking = {
  speed: 5, // m/s from which a gate gives way
  keep: .9, // share of the speed left after breaking one
  bounce: .22, // share given back by one that holds
  nose: .93, // metres from the middle of the bicycle to the front of the wheel
  hold: .15, slow: .35, back: .28, // seconds of slow motion, its pace, and seconds to recover from it
}

export type Gate = Point & { id: string, yaw: number, half: number }
export type Hit = {
  gate: Gate
  breaks: boolean
  speed: number // m/s along the way of the bicycle
  way: number // 1 going along the yaw of the gate, -1 against it
  aside: number // metres to the right of the middle of the gate, seen along its yaw
}

// Whether the leading wheel reaches a closed gate during the next `dt` seconds. It looks at the way
// ahead instead of at where the wheel ends up, so no speed or frame rate can jump over the planks.
// `push` is what the rider does with the pedals, for somebody who leans on the gate from a standstill.
export function meet(gates: Iterable<Gate>, pose: Pose, dt: number, push = 0): Hit | undefined {
  const forward = Math.sign(pose.speed || push), pace = Math.abs(pose.speed)
  if (!forward) return
  const ux = Math.sin(pose.yaw) * forward, uz = -Math.cos(pose.yaw) * forward
  for (const gate of gates) {
    const nx = Math.sin(gate.yaw), nz = -Math.cos(gate.yaw), dx = gate.x - pose.x, dz = gate.z - pose.z
    const away = dx * nx + dz * nz, way = Math.sign(away) || 1, into = (ux * nx + uz * nz) * way
    // Riding along it is not riding into it.
    if (into < .3) continue
    const far = Math.abs(away) / into
    if (far - breaking.nose > pace * dt + .02) continue
    const aside = (ux * far - dx) * -nz + (uz * far - dz) * nx
    if (Math.abs(aside) > gate.half + .1) continue
    return { gate, breaks: pace >= breaking.speed, speed: pace, way, aside }
  }
}

// Pace of the world `age` seconds after a gate has broken.
export function slowed(age: number) {
  const t = Math.max(0, Math.min(1, (age - breaking.hold) / breaking.back))
  return age < 0 ? 1 : breaking.slow + (1 - breaking.slow) * t * t * (3 - 2 * t)
}

// Remembers which shortcuts are open, for ever, and whether the advice and the letter have been given.
export function createShortcuts(all: readonly { id: string }[], store: Pick<Storage, 'getItem' | 'setItem'> | undefined = globalThis.localStorage) {
  const open = new Set<string>()
  let advised = false, asked = false
  try {
    const known = JSON.parse(store?.getItem(key) ?? 'null') as { open?: unknown, advised?: unknown, asked?: unknown } | null
    if (Array.isArray(known?.open)) for (const { id } of all) if (known.open.includes(id)) open.add(id)
    advised = known?.advised === true
    asked = known?.asked === true
  } catch { /* Un registro dañado solo vuelve a cerrar los portones. */ }
  function save() {
    try { store?.setItem(key, JSON.stringify({ open: [...open], advised, asked })) } catch { /* Sin espacio: vale solo para esta sesión. */ }
  }
  return {
    open: open as ReadonlySet<string>,
    unlock(id: string) {
      if (open.has(id) || !all.some(o => o.id === id)) return false
      open.add(id)
      save()
      return true
    },
    // Whether the workshop still has to ask for help: once, and only while something is closed.
    get letter() { return !asked && open.size < all.length },
    ask() {
      asked = true
      save()
    },
    // True only the first time.
    advise() {
      if (advised) return false
      advised = true
      save()
      return true
    },
  }
}
