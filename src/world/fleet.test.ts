import { Box3, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { carKit } from './cars'
import { fleet, type VehicleType } from './fleet'

const types: [string, VehicleType][] = Object.entries(fleet)

it.each(types)('%s: the figures match its bodywork and its collision circles', (id, type) => {
  expect(type.id).toBe(id)
  const size = new Box3().setFromObject(carKit().build(type, type.colours[0]!)).getSize(new Vector3())
  // A bar to hold on to stands off the tail, over the front wheel of whoever does.
  if (type.tow?.rail) size.z -= type.tow.rope
  expect(size.z).toBeGreaterThan(type.length - .1)
  expect(size.z).toBeLessThan(type.length + .3)
  // Mirrors stick out a little.
  expect(size.x).toBeGreaterThan(type.width)
  expect(size.x).toBeLessThan(type.width + .4)
  // The circles reach both bumpers and leave no hole between them.
  const ats = type.circles.map(o => o.at), r = Math.max(...type.circles.map(o => o.r))
  expect(Math.max(...ats) + r).toBeCloseTo(type.length / 2, 1)
  expect(Math.min(...ats) - r).toBeCloseTo(-type.length / 2, 1)
  ats.slice(1).forEach((at, i) => { expect(at - ats[i]!).toBeLessThan(2 * r) })
  expect(r).toBeGreaterThanOrEqual(type.width / 2)
})

it('keeps the models of each kind and colour apart', () => {
  const { build } = carKit(), [red, blue] = [build(fleet.car, '#ff0000'), build(fleet.car, '#0000ff')]
  const colours = (o: typeof red) => o.children.map(mesh => (mesh as unknown as { material: { color: { getHexString(): string } } }).material.color.getHexString())
  expect(colours(red)).toContain('ff0000')
  expect(colours(blue)).not.toContain('ff0000')
  expect(colours(blue)).toContain('0000ff')
})
