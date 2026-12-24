import { BufferGeometry, Float32BufferAttribute } from 'three'
import type { Point } from '../core/contracts'
import { curb, height } from './relief'

// Offset from the street centre line, and the offset sampled by the painted ground map.
const profile = [[5.001, 5.1], [5.1, 5.1], [5.35, 5.35], [6.82, 6.7], [6.919, 6.7]] as const

// The point `d` metres outside (rounded corners) or inside (sharp corners) the street loop.
function loop(d: number, outer: boolean): Point[] {
  const points: Point[] = []
  const side = outer ? d : -d
  const x0 = 0 - side, x1 = 44 + side, z0 = -24 - side, z1 = 40 + side
  function line(ax: number, az: number, bx: number, bz: number) {
    // A fixed count keeps every offset aligned vertex for vertex.
    for (let i = 0; i < 160; i++) points.push({ x: ax + (bx - ax) * i / 160, z: az + (bz - az) * i / 160 })
  }
  function corner(cx: number, cz: number, from: number) {
    for (let i = 0; i < 16; i++) {
      const a = from + i / 16 * Math.PI / 2
      points.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d })
    }
  }
  if (outer) {
    corner(0, -24, Math.PI)
    line(0, z0, 44, z0)
    corner(44, -24, -Math.PI / 2)
    line(x1, -24, x1, 40)
    corner(44, 40, 0)
    line(44, z1, 0, z1)
    corner(0, 40, Math.PI / 2)
    line(x0, 40, x0, -24)
  } else {
    line(x0, z0, x1, z0)
    line(x1, z0, x1, z1)
    line(x1, z1, x0, z1)
    line(x0, z1, x0, z0)
  }
  return points
}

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
