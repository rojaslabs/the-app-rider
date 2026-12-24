import { describe, expect, it } from 'vitest'
import { Mesh, Scene, ShaderMaterial, Vector3 } from 'three'
import { skyAt } from '../sky'
import { createVista } from './index'

describe('lake vista', () => {
  it('leaves assembly to the caller and meets the shore at the specified level', () => {
    const scene = new Scene()
    const { root } = createVista(scene)
    expect(scene.children).toHaveLength(0)
    const lake = root.children.find(child => child instanceof Mesh && child.geometry.type === 'PlaneGeometry')!
    const edge = lake.localToWorld(new Vector3(0,320,0).negate())
    expect(edge.y).toBeCloseTo(-.4)
    expect(edge.z).toBeCloseTo(-30)
  })

  it('shares absolute animation time and daylight without rebuilding meshes', () => {
    const { root, update, paint } = createVista(new Scene())
    const children = [...root.children]
    update(4)
    update(9)
    const dusk = skyAt(18.6, 'cloudy')
    paint(dusk)
    expect(root.children).toEqual(children)
    for (const child of children) {
      const { uniforms } = (child as Mesh).material as ShaderMaterial
      expect(uniforms.sun!.value).toEqual(dusk.sun)
      expect(uniforms.mist!.value).toEqual(dusk.mist)
      expect(uniforms.cover!.value).toBe(dusk.cover)
      if (uniforms.clockTime) expect(uniforms.clockTime.value).toBe(9)
    }
  })
})
