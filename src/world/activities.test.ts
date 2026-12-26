import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { createActivity, type Activity } from './activities'
import { createPerson } from './folk'
import { neighbours } from './looks'

const all: readonly Activity[] = ['sunbathe', 'sit', 'bench', 'play', 'sandcastle', 'volley', 'stretch', 'chat', 'work']

function measure(kind: Activity, look = neighbours[96]!, t = 1.2) {
  const person = createPerson(look), act = createActivity(kind, person.tall / 1.74)
  for (let i = 0; i < 40; i++) person.update(.05, t + i * .05, act, 0)
  person.root.updateMatrixWorld(true)
  const mesh = person.root.children.find(node => node.name === 'person') as Parameters<typeof person.root.add>[0] & {
    geometry: { getAttribute(name: string): { count: number } }
    getVertexPosition(i: number, to: Vector3): Vector3
  }
  const points: Vector3[] = []
  for (let i = 0; i < mesh.geometry.getAttribute('position').count; i++) {
    points.push(mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld))
  }
  const minY = Math.min(...points.map(p => p.y)), maxY = Math.max(...points.map(p => p.y))
  person.dispose()
  return { points, minY, maxY, tall: person.tall }
}

it.each(all)('%s: produces valid finite skinned poses over time', kind => {
  const a = measure(kind, neighbours[96]!, .4), b = measure(kind, neighbours[96]!, 2.1)
  expect(a.points.every(p => Number.isFinite(p.x + p.y + p.z))).toBe(true)
  expect(b.points.every(p => Number.isFinite(p.x + p.y + p.z))).toBe(true)
  expect(a.minY).toBeGreaterThan(-.04)
  expect(b.minY).toBeGreaterThan(-.04)
  expect(a.maxY).toBeLessThan(a.tall + .6)
})

it('lowers sunbathers, sitters and sandcastle builders close to the ground while keeping players and volleyballers active', () => {
  const sun = measure('sunbathe'), sat = measure('sit'), sand = measure('sandcastle', neighbours[106]!)
  const volley = measure('volley', neighbours[97]!, 2.8)
  expect(sun.maxY).toBeLessThan(.95)
  expect(sat.maxY).toBeLessThan(1.25)
  expect(sand.maxY).toBeLessThan(1.05)
  expect(volley.maxY).toBeGreaterThan(1.6)
})
