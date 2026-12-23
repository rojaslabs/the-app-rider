import { describe, expect, it } from 'vitest'
import { Mesh, Scene, ShaderMaterial, Vector3 } from 'three'
import { createVista } from './index'

describe('lake vista', () => {
  it('leaves assembly to the caller and meets the shore at the specified level', () => {
    const scene = new Scene()
    const { root } = createVista(scene)
    expect(scene.children).toHaveLength(0)
    const lake = root.children.find(child => child instanceof Mesh && child.geometry.type === 'PlaneGeometry')!
    const edge = lake.localToWorld(new Vector3(0,-160,0))
    expect(edge.y).toBeCloseTo(-.4)
    expect(edge.z).toBeCloseTo(-30)
  })

  it('shares absolute animation time and daylight without rebuilding meshes', () => {
    const { root, update, setDaylight } = createVista(new Scene())
    const children = [...root.children]
    update(4)
    update(9)
    setDaylight(1)
    expect(root.children).toEqual(children)
    for (const child of children) {
      const { uniforms } = (child as Mesh).material as ShaderMaterial
      expect(uniforms.day!.value).toBe(1)
      expect(uniforms.sun!.value).toEqual(new Vector3(-42,22,27).normalize())
      if (uniforms.clockTime) expect(uniforms.clockTime.value).toBe(9)
    }
  })
})
