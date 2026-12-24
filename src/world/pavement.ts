import { BufferGeometry, Float32BufferAttribute } from 'three'
import type { Point } from '../core/contracts'
import { blockLine } from './block'
import { curb, height } from './relief'

// Offset from the street centre line, and the offset sampled by the painted ground map.
const profile = [[5.001, 5.1], [5.1, 5.1], [5.35, 5.35], [6.82, 6.7], [6.919, 6.7]] as const

// Points `d` metres outside or inside the street loop, at every offset aligned vertex for vertex.
const loop = (d: number, outer: boolean): Point[] => blockLine(outer ? d : -d, 160, 24)

// Raised pavement and kerb stones, textured by the same map as the ground below them.
export function pavementGeometry(uvOf: (p: Point) => [number, number]) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  for (const outer of [true, false]) {
    const rows = profile.map(([d, painted]) => ({ at: loop(d, outer), paint: loop(painted, outer) }))
    const count = rows[0]!.at.length, base = positions.length / 3
    for (let i = 0; i < count; i++) {
      rows.forEach(({ at, paint }, j) => {
        const p = at[i]!
        // The outermost vertices stay on the ground to close the faces.
        const lift = j === 0 || j === profile.length - 1 ? 0 : curb(p)
        positions.push(p.x, height(p) + lift + .002, p.z)
        uv.push(...uvOf(paint[i]!))
      })
    }
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count
      const flat = (k: number) => curb(rows[2]!.at[k]!) === 0
      if (flat(i) && flat(next)) continue
      for (let j = 0; j < profile.length - 1; j++) {
        const a = base + i * profile.length + j, b = base + next * profile.length + j
        // Both loops run the same way, so the inner one needs the opposite winding.
        if (outer) indices.push(a, b, a + 1, b, b + 1, a + 1)
        else indices.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  // Flat facets keep the kerb edge crisp.
  const faceted = geometry.toNonIndexed()
  faceted.computeVertexNormals()
  return faceted
}
