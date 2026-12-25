import { describe, expect, it } from 'vitest'
import { Mesh, Scene, ShaderMaterial } from 'three'
import { skyAt } from '../sky'
import { createVista } from './index'
import { inland } from '../../data/island'

describe('lake vista', () => {
  it('leaves assembly to the caller and meets the shore at the specified level', () => {
    const scene = new Scene()
    const { root } = createVista(scene)
    expect(scene.children).toHaveLength(0)
    const lake = root.children.find(child => child instanceof Mesh && child.geometry.getAttribute('depth')) as Mesh
    const at = lake.geometry.getAttribute('position'), depth = lake.geometry.getAttribute('depth')
    const points = Array.from({ length: at.count }, (_, i) => ({ x: at.getX(i), y: at.getY(i), z: at.getZ(i), deep: depth.getX(i) }))
    expect(points.every(p => Math.abs(p.y + .4) < 1e-6)).toBe(true)
    // It starts under the sand and gets deeper away from the shore.
    expect(Math.max(...points.map(p => p.z))).toBeGreaterThan(-31)
    expect(points.filter(p => p.z > -30).every(p => p.deep < 0)).toBe(true)
    expect(points.filter(p => p.z < -36 && inland(p.x, p.z) < -2).every(p => p.deep > 0)).toBe(true)
    expect(points.filter(p => p.z < -36 && inland(p.x, p.z) < -12).every(p => p.deep > .4)).toBe(true)
    const island = points.filter(p => inland(p.x, p.z) > 1)
    expect(island.length).toBeGreaterThan(1000)
    expect(island.every(p => p.deep < 0)).toBe(true)
  })

  it('shares absolute animation time and daylight without rebuilding meshes', () => {
    const { root, update, paint } = createVista(new Scene())
    const children = [...root.children]
    update(4)
    update(9)
    const dusk = skyAt(18.6, 'cloudy')
    paint(dusk, .7)
    expect(root.children).toEqual(children)
    for (const child of children) {
      const { uniforms } = (child as Mesh).material as ShaderMaterial
      expect(uniforms.sun!.value).toEqual(dusk.sun)
      expect(uniforms.mist!.value).toEqual(dusk.mist)
      expect(uniforms.cover!.value).toBe(dusk.cover)
      if (uniforms.rainbow) expect(uniforms.rainbow.value).toBe(.7)
      if (uniforms.clockTime) expect(uniforms.clockTime.value).toBe(9)
    }
  })
})
