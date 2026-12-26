import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { carKit } from './cars'
import { fleet } from './fleet'

it('keeps both sedan wheel arches open below the fenders', () => {
  const car = carKit().build(fleet.car, '#d94d3a')
  const paint = car.children.find(o => o instanceof Mesh && o.material.color.getHexString() === 'd94d3a')!
  const bounds = new Box3().setFromObject(car)
  expect(Math.abs(bounds.min.y)).toBeLessThan(.01)
  for (const side of [-1, 1]) for (const axle of [-1.3, 1.3]) {
    const hits = (y: number) => new Raycaster(new Vector3(side * 2, y, axle), new Vector3(-side, 0, 0)).intersectObject(paint)
    expect(hits(.67)).toHaveLength(0)
    expect(hits(.84).length).toBeGreaterThan(0)
  }
})
