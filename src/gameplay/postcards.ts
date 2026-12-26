import type { Point } from '../core/contracts'
import type { BikePaint, Keepsake, Postcard, Stamp } from '../data/postcards'

const storageKey = 'app-rider-travel'

export type CapturedPostcard = {
  readonly image: string
  readonly takenAt: number
}

type SavedTravel = {
  postcards?: Record<string, CapturedPostcard>
  stamps?: string[]
  keepsakes?: string[]
  paint?: string
  bestJump?: number
}

export type SkyCue = {
  readonly night: number
  readonly sunY: number
}

// Finds the best postcard matching what the camera is framing right now, prioritising uncollected ones.
export function matchPostcard(
  all: readonly Postcard[],
  camPos: Point,
  camDir: { x: number, z: number },
  sky: SkyCue,
  collected: ReadonlyMap<string, CapturedPostcard>,
): Postcard | undefined {
  const dirLen = Math.hypot(camDir.x, camDir.z) || 1
  const dx = camDir.x / dirLen, dz = camDir.z / dirLen
  const golden = sky.night < .25 && sky.sunY > .02 && sky.sunY < .34
  const night = sky.night >= .65

  let best: { card: Postcard, score: number } | undefined
  for (const card of all) {
    if (card.time === 'golden' && !golden) continue
    if (card.time === 'night' && !night) continue
    let score = collected.has(card.id) ? 0 : 10
    if (card.x !== undefined && card.z !== undefined) {
      const tx = card.x - camPos.x, tz = card.z - camPos.z
      const dist = Math.hypot(tx, tz)
      const reach = (card.radius ?? 55) + 25
      if (dist > reach) continue
      const align = dist < 10 ? 1 : (tx * dx + tz * dz) / dist
      if (align < .48) continue
      score += align * 4 + (1 - dist / reach) * 2
    } else {
      score += 1
    }
    if (!best || score > best.score) best = { card, score }
  }
  return best?.card
}

export function createTravelBook(
  allPostcards: readonly Postcard[],
  allStamps: readonly Stamp[],
  store: Pick<Storage, 'getItem' | 'setItem'> | undefined = globalThis.localStorage,
  allKeepsakes: readonly Keepsake[] = [],
  allPaints: readonly BikePaint[] = [],
) {
  const photos = new Map<string, CapturedPostcard>()
  const stamped = new Set<string>()
  const foundKeepsakes = new Set<string>()
  const validCard = new Set(allPostcards.map(c => c.id))
  const validStamp = new Set(allStamps.map(s => s.id))
  const validKeepsake = new Set(allKeepsakes.map(k => k.id))
  const validPaint = new Set(allPaints.map(p => p.id))
  let paintId = allPaints[0]?.id ?? 'teal'
  let bestJump = 0

  try {
    const raw = store?.getItem(storageKey)
    if (raw) {
      const parsed = JSON.parse(raw) as SavedTravel
      if (parsed.postcards && typeof parsed.postcards === 'object') {
        for (const [id, entry] of Object.entries(parsed.postcards)) {
          if (validCard.has(id) && entry && typeof entry.image === 'string') {
            photos.set(id, { image: entry.image, takenAt: Number(entry.takenAt) || 0 })
          }
        }
      }
      if (Array.isArray(parsed.stamps)) {
        for (const id of parsed.stamps) if (validStamp.has(id)) stamped.add(id)
      }
      if (Array.isArray(parsed.keepsakes)) {
        for (const id of parsed.keepsakes) if (validKeepsake.has(id)) foundKeepsakes.add(id)
      }
      if (typeof parsed.paint === 'string' && validPaint.has(parsed.paint)) paintId = parsed.paint
      if (typeof parsed.bestJump === 'number' && Number.isFinite(parsed.bestJump)) bestJump = Math.max(0, parsed.bestJump)
    }
  } catch { /* Sin almacenamiento persistente se usa memoria de sesión. */ }

  function save() {
    try {
      const payload: SavedTravel = {
        postcards: Object.fromEntries(photos),
        stamps: [...stamped],
        keepsakes: [...foundKeepsakes],
        paint: paintId,
        bestJump,
      }
      store?.setItem(storageKey, JSON.stringify(payload))
    } catch { /* Cuota llena: mantener el estado en memoria sin interrumpir el juego. */ }
  }

  const totalScore = () => photos.size + stamped.size + foundKeepsakes.size

  return {
    postcards: allPostcards,
    stamps: allStamps,
    keepsakes: allKeepsakes,
    paints: allPaints,
    photos: photos as ReadonlyMap<string, CapturedPostcard>,
    stamped: stamped as ReadonlySet<string>,
    foundKeepsakes: foundKeepsakes as ReadonlySet<string>,
    get paint() { return allPaints.find(p => p.id === paintId) ?? allPaints[0] },
    get bestJump() { return bestJump },
    get score() { return totalScore() },
    unlocked(paint: BikePaint) { return totalScore() >= paint.need },
    setPaint(id: string): BikePaint | undefined {
      const target = allPaints.find(p => p.id === id)
      if (!target || totalScore() < target.need) return undefined
      paintId = target.id
      save()
      return target
    },
    recordJump(metres: number): boolean {
      if (metres < 2.2 || metres <= bestJump + .15) return false
      bestJump = Math.round(metres * 10) / 10
      save()
      return true
    },
    recordPhoto(id: string, image: string): boolean {
      if (!validCard.has(id)) return false
      const isNew = !photos.has(id)
      photos.set(id, { image, takenAt: Date.now() })
      save()
      return isNew
    },
    checkStamp(at: Point): Stamp | undefined {
      for (const s of allStamps) {
        if (stamped.has(s.id)) continue
        if (Math.hypot(at.x - s.x, at.z - s.z) < 3.4) {
          stamped.add(s.id)
          save()
          return s
        }
      }
      return undefined
    },
    checkKeepsake(at: Point): Keepsake | undefined {
      for (const k of allKeepsakes) {
        if (foundKeepsakes.has(k.id)) continue
        if (Math.hypot(at.x - k.x, at.z - k.z) < 2.8) {
          foundKeepsakes.add(k.id)
          save()
          return k
        }
      }
      return undefined
    },
  }
}
