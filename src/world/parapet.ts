import type { Point } from '../core/contracts'
import { groundHeight, height, span } from './relief'
import { ringLength, ringSpot } from './ringline'
import { onBridge, ring, roadAt, roadsNear } from './roads'

type Post = { x: number, y: number, z: number }
// A rail runs beside the ring wherever the ground falls away towards the town, open at junctions.
export const panels: { a: Post, b: Post }[] = []
export const rail: Point[] = []

const beside = (s: number, out: number) => ringSpot(s, -9 - out)
function guarded(s: number) {
  const p = beside(s, 1.05)
  if (onBridge(p.z - 3) || height(ringSpot(s)) - groundHeight(beside(s, 7)) < 1.7) return false
  return ![...roadsNear(p)].some(hit => hit.route !== ring && hit.distance - hit.route.width / 2 < 1.6)
}
const count = Math.round(ringLength / 2.4), length = ringLength / count
for (let i = 0; i < count; i++) {
  if (!guarded(i * length) || !guarded((i + 1) * length)) continue
  const post = (s: number) => {
    const { x, z } = beside(s, 1.05)
    return { x, z, y: height({ x, z }) }
  }
  panels.push({ a: post(i * length), b: post((i + 1) * length) })
  // Close enough together to slide along without a wobble.
  for (let k = 0; k < 8; k++) rail.push(beside((i + k / 8) * length, 1.05))
  rail.push(beside((i + .9999) * length, 1.05))
}

// Low walls on both sides of the stone bridge into town. They also keep whoever wades below from
// coming up through the deck.
export const parapetEnds: { a: Post, b: Post }[] = []
for (const side of [-1, 1]) {
  const post = (x: number): Post => {
    const { z } = roadAt({ x, z: span.z })!
    return { x, z: z + side * (span.route.width / 2 + .34), y: height({ x, z }) }
  }
  const from = span.x - span.reach, pieces = 6, long = 2 * span.reach / pieces
  for (let i = 0; i < pieces; i++) {
    parapetEnds.push({ a: post(from + i * long), b: post(from + (i + 1) * long) })
    for (let k = 0; k < 10; k++) rail.push(post(from + (i + k / 10) * long))
  }
}
