import { expect, it } from 'vitest'
import { Box3, Group, InstancedMesh, Matrix4, Vector3 } from 'three'
import { lagoon, lagoonAt } from './country'
import { picnic } from './outland'
import { createKit, painter } from './palette'
import { groundHeight, height } from './relief'
import { stops } from './stops'
import { bench, table } from './stops/parts'

const gapUnder = (root: Group) => {
  const box = new Box3(), m = new Matrix4(), v = new Vector3()
  let lowest = Infinity, highest = -Infinity
  for (const node of root.children) if (node instanceof InstancedMesh) {
    node.geometry.computeBoundingBox()
    const { min, max } = node.geometry.boundingBox!
    for (let i = 0; i < node.count; i++) {
      node.getMatrixAt(i, m)
      let bottom = Infinity, at = new Vector3()
      for (let k = 0; k < 8; k++) {
        v.set(k & 1 ? max.x : min.x, k & 2 ? max.y : min.y, k & 4 ? max.z : min.z).applyMatrix4(m)
        box.expandByPoint(v)
        if (v.y < bottom) { bottom = v.y; at = v.clone() }
      }
      lowest = Math.min(lowest, bottom - groundHeight(at))
      if (bottom - groundHeight(at) < .3) highest = Math.max(highest, bottom - groundHeight(at))
    }
  }
  return { lowest, highest }
}

it('stands every bench and table on all its legs, hillsides included', () => {
  const kit = createKit()
  for (const make of [bench, table]) for (const [x, z] of [[-86, 72], [150, 90], [60, 330], [-300, 600], [212, -14], [-60, 520]] as const) {
    const root = new Group(), { brush, finish } = painter(root, kit)
    make(brush, x, z, .7)
    finish()
    const { lowest, highest } = gapUnder(root)
    // Feet sink a little into the grass, and none of them hangs in the air.
    expect(lowest, `${x},${z}`).toBeLessThan(.02)
    expect(lowest, `${x},${z}`).toBeGreaterThan(-.45)
    expect(highest, `${x},${z}`).toBeLessThan(.12)
  }
})

it('puts picnic tables on level ground', () => {
  for (const [x, z] of picnic) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
    expect(Math.abs(groundHeight({ x: x + u, z: z + v }) - groundHeight({ x, z })), `${x},${z}`).toBeLessThan(.2)
})

it('leaves nothing hanging over the ground at any stop', () => {
  const kit = createKit()
  for (const stop of stops) {
    const root = new Group(), { brush, finish } = painter(root, kit)
    // Pieces drawn with one brush belong together: at least one of them has to touch the ground, the
    // water or the top of something that does.
    const strokes: { x: number, z: number, low: number, top: number }[] = []
    const watched: typeof brush = (x = 0, z = 0, yaw = 0, shadow = true, elevation = height({ x, z }), lay = false) => {
      const draw = brush(x, z, yaw, shadow, elevation, lay), stroke = { x, z, low: Infinity, top: -Infinity }
      strokes.push(stroke)
      return (mesh, color, dx, dy, dz, w, h, d, ...turn) => {
        const at = { x: x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z: z - dx * Math.sin(yaw) + dz * Math.cos(yaw) }
        // Round shapes are given by their radius.
        const round = ['pole', 'cone', 'leaf', 'fir', 'aspen', 'bud'].includes(mesh) ? 2 : 1, tilted = turn.some(v => Math.abs(v ?? 0) > .8)
        stroke.low = Math.min(stroke.low, elevation + dy - (mesh === 'gable' ? 0 : Math.max(['leaf', 'aspen', 'bud'].includes(mesh) ? h * 2 : h, tilted ? w * round : 0) / 2) - Math.max(groundHeight(at), at.z < -29 ? -.4 : lagoonAt(at.x, at.z) < 1 ? lagoon.level : -Infinity))
        stroke.top = Math.max(stroke.top, elevation + dy + h / 2 - groundHeight(at))
        draw(mesh, color, dx, dy, dz, w, h, d, ...turn as [number?, number?, number?])
      }
    }
    stop.near(watched)
    finish()
    for (const { x, z, low } of strokes) if (low < Infinity && !strokes.some(o => o.low < .12 && Math.hypot(o.x - x, o.z - z) < 3 && o.top > low - .3)) expect(low, `${stop.x},${stop.z}: ${x},${z}`).toBeLessThan(.12)
  }
})
