import { Box3, BufferAttribute, Mesh, SkinnedMesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { createModel } from './model'

it('draws the bicycle and its rider in a single call, on bones that follow every joint', () => {
  const { model } = createModel(), drawn: Mesh[] = []
  model.traverseVisible(node => { if (node instanceof Mesh) drawn.push(node) })
  const welded = drawn.filter(node => node instanceof SkinnedMesh)
  expect(welded).toHaveLength(1)
  // Besides, only the rear light and the parcel, which come and go.
  expect(drawn.length).toBeLessThan(9)
  const { skeleton, geometry } = welded[0] as SkinnedMesh, bones = geometry.getAttribute('skinIndex')
  for (let i = 0; i < bones.count; i++) expect(bones.getX(i)).toBeLessThan(skeleton.bones.length)
  // Both feet stand on their pedals and the head is where a head goes.
  model.updateMatrixWorld(true)
  const box = new Box3().setFromBufferAttribute(new BufferAttribute(new Float32Array(Array.from({ length: bones.count }, (_, i) => (welded[0] as SkinnedMesh).getVertexPosition(i, new Vector3()).toArray()).flat()), 3))
  expect(box.min.y).toBeGreaterThan(-.02)
  expect(box.max.y).toBeGreaterThan(1.6)
  expect(box.max.y).toBeLessThan(2)
  expect(box.max.x - box.min.x).toBeLessThan(.9)
})

it('renders the articulated courier immediately with faceted materials', () => {
  const { rider } = createModel()
  let parts = 0
  rider.group.traverse(node => {
    if (!(node instanceof Mesh)) return
    parts++
    expect(node.material.flatShading).toBe(true)
    expect(node.material.map).toBeNull()
  })
  expect(parts).toBeGreaterThan(0)
})
