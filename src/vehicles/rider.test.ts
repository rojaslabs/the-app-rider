import { Mesh } from 'three'
import { expect, it } from 'vitest'
import { createModel } from './model'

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
