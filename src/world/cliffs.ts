import { cliffs, waterfalls } from './landform'
import { panels } from './parapet'
import { nearWater } from './pools'
import { pine } from './flora'
import type { Brush } from './palette'
import { groundHeight } from './relief'
import { ringAt, ringLength, ringSpot } from './ringline'
import { clearOfRoads, roadAt } from './roads'

const tones = ['#dcb98f', '#cfab82', '#e6caa2', '#b8966f', '#cdae8e', '#c2a07a']
const hash = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return v - Math.floor(v)
}

// Big weathered blocks stacked over every steep face, whatever cut it.
export function rockFaces(brush: Brush) {
  const placed = new Map<string, { x: number, y: number, z: number, size: number }[]>()
  const spots: { x: number, z: number, luck: number }[] = []
  for (let x = -150; x < 60; x += 1.3) for (let z = -20; z < 176; z += 1.3)
    spots.push({ x: x + hash(x, z), z: z + hash(z, x), luck: hash(x * 1.7, z * 2.3) })
  // Largest first, so the small ones fill the gaps.
  spots.sort((a, b) => b.luck - a.luck)
  for (const { x, z, luck } of spots) {
    const dx = (groundHeight({ x: x + 1, z }) - groundHeight({ x: x - 1, z })) / 2
    const dz = (groundHeight({ x, z: z + 1 }) - groundHeight({ x, z: z - 1 })) / 2
    const slope = Math.hypot(dx, dz)
    if (slope < 1.05) continue
    const { s, out, outer } = ringAt(x, z)
    if ((outer && out < 13 && waterfalls.some(fall => Math.abs(s - fall) < 3.4)) || nearWater({ x, z }, .7)) continue
    // Never hang over a road.
    const near = roadAt({ x, z }), clear = near ? near.distance - near.route.width / 2 : 20
    const size = Math.min(2.2 + 4.4 * luck ** 2, (clear - .5) * 1.5, outer || out > 6 ? 9 : 3)
    if (size < 1) continue
    let y = groundHeight({ x, z })
    // On the valley side they stay below the rail, clear of the view.
    if (!outer && out < 9) y = Math.min(y, groundHeight(ringSpot(s)) - size * .5)
    const cx = Math.floor(x / 6), cz = Math.floor(z / 6)
    let crowded = false
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      crowded ||= !!placed.get(`${cx + i}:${cz + j}`)?.some(o => Math.hypot(o.x - x, (o.y - y) * 1.25, o.z - z) < (o.size + size) * .33)
    if (crowded) continue
    const key = `${cx}:${cz}`
    placed.set(key, [...placed.get(key) ?? [], { x, y, z, size }])
    const turn = hash(z, x * 3), draw = brush(x, z, Math.atan2(dx, dz) + (turn - .5) * .5, true, y)
    draw(turn > .5 ? 'slab' : 'crag', tones[Math.floor(hash(x * 5, z) * tones.length)]!, 0, -size * .06, size * .2,
      size * (1.05 + .5 * turn), size * (.72 + .4 * hash(x, z * 7)), size * .95, 0, (hash(x * 9, z) - .5) * .28, (turn - .5) * .2)
  }
  // Shrubs, grass and small pines hold on to every ledge.
  for (const { x, z, luck } of spots) {
    if (luck < .55) continue
    const { s, out, outer } = ringAt(x, z)
    if (!outer || cliffs(s) < .3 || out < 5 || out > 60 || waterfalls.some(fall => Math.abs(s - fall) < 4) || nearWater({ x, z }, .6) || !clearOfRoads({ x, z }, 1.2)) continue
    const rim = groundHeight({ x, z }), front = groundHeight(ringSpot(s, out - 2.4))
    // Only where a wall ends: flat here, and falling away in front.
    if (rim - front < 2.2 || groundHeight(ringSpot(s, out + 2.4)) - rim > 2.2) continue
    const draw = brush(x, z, luck * 40), size = .7 + 1.1 * hash(x, z * 3)
    draw('aspen', ['#7d9a45', '#5f8c41', '#94a94c', '#4d7a48'][Math.floor(luck * 97) % 4]!, 0, size * .35, 0, size, size * .62, size * .9, luck * 9)
    if (luck > .93) pine(draw, 5 + 4 * hash(z, x), 1 + Math.floor(luck * 400) % 13)
  }
  // Fallen rocks and shrubs along the foot and the rim.
  for (let s = 0; s < ringLength; s += 1.7) {
    if (cliffs(s) < .3 || waterfalls.some(fall => Math.abs(s - fall) < 8)) continue
    const luck = hash(s, 3), p = ringSpot(s, 1.7 + luck)
    if (!clearOfRoads(p, .9)) continue
    const draw = brush(p.x, p.z, s)
    if (luck > .55) draw('leaf', tones[Math.floor(luck * 60) % 6]!, 0, .12, 0, .28 + .3 * luck, .3, .35, s)
    else draw('aspen', luck > .3 ? '#7d9a45' : '#5f8c41', 0, .16, 0, .4 + luck * .4, .34 + luck * .4, .45, s)
  }
}

// Pale concrete balustrade on the town side: pillars, balusters and a broad handrail.
export function balustrade(brush: Brush) {
  for (const { a, b } of panels) {
    const length = Math.hypot(b.x - a.x, b.z - a.z), rise = b.y - a.y
    const draw = brush(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), true, a.y), tilt = -Math.atan2(rise, length), run = Math.hypot(length, rise)
    draw('box', '#d8c3a2', 0, .4, 0, .36, 1.5, .36)
    draw('box', '#e8d6b8', 0, 1.18, 0, .44, .1, .44)
    draw('box', '#cdb695', 0, .02 + rise / 2, length / 2, .3, .5, run, 0, tilt)
    draw('box', '#e2cfae', 0, .98 + rise / 2, length / 2, .3, .14, run, 0, tilt)
    for (let i = 1; i < 7; i++) draw('box', '#d8c3a2', 0, .6 + rise * i / 7, length * i / 7, .13, .68, .17)
  }
}
