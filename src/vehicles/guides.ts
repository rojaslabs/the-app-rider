import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial } from 'three'
import type { Point, Terrain } from '../core/contracts'

const steps = 15, stride = .55, wide = .035, white = [1, .97, .86, .5] as const, red = [1, .25, .16, .95] as const

// Two lines on the ground ahead, as far apart as the load is wide: they turn red where it does not fit.
export function createGuides() {
  const n = (steps + 1) * 4, position = new BufferAttribute(new Float32Array(n * 3), 3), color = new BufferAttribute(new Float32Array(n * 4), 4)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', position)
  geometry.setAttribute('color', color)
  geometry.setIndex(Array.from({ length: steps }, (_, i) => [0, 2].flatMap(k => { const a = i * 4 + k; return [a, a + 1, a + 4, a + 1, a + 5, a + 4] })).flat())
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }))
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.name = 'guides'
  // It rides along with the bicycle, but lies on the ground in world coordinates.
  mesh.updateMatrixWorld = () => { /* Always at the origin. */ }
  // Returns whether the load clears everything on the way, `bend` being the curve of the path in rad/m.
  function update(world: Terrain, p: Point, yaw: number, bend: number, reach: number) {
    mesh.visible = reach > 0
    if (!reach) return true
    let { x, z } = p, way = yaw, clear = true
    for (let i = 0; i <= steps; i++) {
      const right = { x: Math.cos(way), z: Math.sin(way) }
      for (const [k, side] of [-1, 1].entries()) {
        const tip = { x: x + right.x * side * reach, z: z + right.z * side * reach }, free = !world.resolve({ x, z }, tip, .1).blocked
        if (!free) clear = false
        const tone = free ? white : red, far = Math.min(1, (steps - i) / 5) * Math.min(1, (i + .5) / 2)
        for (const [j, edge] of [-wide, wide].entries()) {
          const at = { x: tip.x + right.x * edge * (free ? 1 : 2), z: tip.z + right.z * edge * (free ? 1 : 2) }, v = i * 4 + k * 2 + j
          position.setXYZ(v, at.x, world.height(at) + .03, at.z)
          color.setXYZW(v, tone[0], tone[1], tone[2], tone[3] * far)
        }
      }
      x += Math.sin(way) * stride
      z -= Math.cos(way) * stride
      way += bend * stride
    }
    position.needsUpdate = color.needsUpdate = true
    return clear
  }
  return { mesh, update }
}
