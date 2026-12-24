import { expect, it } from 'vitest'
import { finish } from './ground'
import { block, blockLine } from './block'
import { clearGround, cornerAt, junctions, junctionsNear, offAsphalt, spotAt } from './junctions'
import { groundHeight, height } from './relief'
import { junctionMesh, roadMesh, stretches } from './roadmesh'
import { routes, townRoad } from './roads'

const streets = routes.filter(r => r.surface === 'street' && !r.closed && r.name !== 'pier')

it('joins the end of every street to the road it meets', () => {
  for (const route of streets) for (const first of [true, false]) {
    if (!first && route.deadEnd) continue
    expect(junctions.some(o => o.arms.some(a => a.route === route && a.first === first)), `${route.name} ${first}`).toBe(true)
  }
})

it('makes one surface of the roads that meet: rounded corners, no steps and nothing poking through', () => {
  for (const o of junctions) {
    let corners = 0
    for (let dx = -o.radius; dx < o.radius; dx += .5) for (let dz = -o.radius; dz < o.radius; dz += .5) {
      const p = { x: o.x + dx, z: o.z + dz }, spot = spotAt(o, p)
      if (!spot || spot.rim > -.2) continue
      const own = o.arms.every(a => { const side = spot.arms.find(q => q.arm === a); return !side || side.b > 0 }) && spot.out > 0
      if (own) corners++
      if (townRoad(p) < 6.5) continue
      const y = height(p), next = { x: p.x + .5, z: p.z }, beside = spotAt(o, next)
      if (beside && beside.rim < -.2) expect(Math.abs(height(next) - y), `${o.host?.name} ${p.x},${p.z}`).toBeLessThan(.2)
      expect(groundHeight(p), `${o.host?.name} ${p.x},${p.z}`).toBeLessThan(y + .02)
    }
    expect(corners, o.host?.name ?? 'town').toBeGreaterThan(8)
  }
})

it('keeps plants and posts off the rounded corners', () => {
  const o = junctions.find(q => q.host?.name === 'circuit')!
  let found = 0
  for (let dx = -o.radius; dx < o.radius; dx += .7) for (let dz = -o.radius; dz < o.radius; dz += .7) {
    const p = { x: o.x + dx, z: o.z + dz }, corner = cornerAt(p)
    if (!corner || corner.rim > 0) continue
    found++
    expect(clearGround(p, .2)).toBe(false)
    expect(junctionsNear(p)).toContain(o)
  }
  expect(found).toBeGreaterThan(10)
})

it('paints the outline of a junction without gaps', () => {
  const o = junctions.find(q => q.host?.name === 'valley')!, { geometry } = finish(junctionMesh(o)), rim = geometry.getAttribute('rim'), gate = geometry.getAttribute('gate')
  expect(rim.count).toBeGreaterThan(1500)
  expect(Array.from(rim.array).every(Number.isFinite)).toBe(true)
  // Both sheets are there: the main road and the side road.
  const mouths = Array.from({ length: gate.count }, (_, i) => gate.getX(i))
  expect(mouths.some(v => v === 99)).toBe(true)
  expect(mouths.some(v => v < 5)).toBe(true)
})

it('ends every trail where the asphalt begins', () => {
  let ends = 0
  for (const { route, rank, first, last, x, z } of stretches) {
    if (route.surface !== 'trail') continue
    const { geometry } = roadMesh({ route, rank, first, last, x, z }), at = geometry.getAttribute('position'), gate = geometry.getAttribute('gate')
    for (let i = 0; i < at.count; i++) {
      const gap = offAsphalt({ x: at.getX(i), z: at.getZ(i) })
      if (gap < -.1) { ends++; expect(gate.getY(i), `${route.name} ${at.getX(i)},${at.getZ(i)}`).toBeLessThan(0) }
    }
  }
  expect(ends).toBeGreaterThan(100)
})

it('takes the corners of the villa in a curve', () => {
  const { x, z, w, d, r } = block
  expect(townRoad({ x: x - w, z })).toBeCloseTo(0)
  expect(townRoad({ x: x - w + r - r * Math.SQRT1_2, z: z - d + r - r * Math.SQRT1_2 })).toBeCloseTo(0)
  // The old right angle is well off the line now, yet still on the asphalt.
  expect(townRoad({ x: x - w, z: z - d })).toBeGreaterThan(2.5)
  expect(townRoad({ x: x - w, z: z - d })).toBeLessThan(4)
  const line = blockLine(0, 1, 6)
  for (const [i, p] of line.entries()) {
    const a = line[(i + 1) % line.length]!, b = line[(i + 2) % line.length]!, turn = Math.atan2(b.x - a.x, b.z - a.z) - Math.atan2(a.x - p.x, a.z - p.z)
    expect(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))).toBeLessThan(.3)
  }
})
