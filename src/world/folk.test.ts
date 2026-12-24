import { Vector3 } from 'three'
import { expect, it } from 'vitest'
import { people } from '../data/people'
import { createPerson, type Gesture } from './folk'
import { looks, neighbours } from './looks'

const everyone = [...Object.values(looks), ...neighbours]
// Skinned corners, as they are drawn.
function outline(gesture: Gesture, look = everyone[0]!, speed = 0, t = 1) {
  const person = createPerson(look), points: Vector3[] = []
  for (let i = 0; i < 60; i++) person.update(.05, t + i * .05, gesture, speed)
  person.root.updateMatrixWorld(true)
  const mesh = person.root.children.find(node => node.name === 'person') as Parameters<typeof person.root.add>[0] & { geometry: { getAttribute(name: string): { count: number } }, getVertexPosition(i: number, to: Vector3): Vector3 }
  for (let i = 0; i < mesh.geometry.getAttribute('position').count; i++) points.push(mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld))
  return { person, points }
}

it('has somebody for every name in the messages, and a crowd of different neighbours', () => {
  expect(Object.keys(looks).sort()).toEqual(Object.keys(people).sort())
  expect(new Set(everyone.map(look => JSON.stringify(look))).size).toBe(everyone.length)
  expect(everyone.filter(look => look.child).length).toBeGreaterThan(2)
})

it('stands on the ground at its own height, in one light mesh', () => {
  for (const look of everyone) {
    const { person, points } = outline('idle', look), ys = points.map(p => p.y)
    expect(points.every(p => Number.isFinite(p.x + p.y + p.z))).toBe(true)
    expect(Math.min(...ys)).toBeGreaterThan(-.02)
    expect(Math.min(...ys)).toBeLessThan(.05)
    expect(Math.max(...ys)).toBeGreaterThan(person.tall - .06)
    expect(Math.max(...ys)).toBeLessThan(person.tall + .24) // hats
    expect(person.triangles).toBeLessThan(10000)
    person.dispose()
  }
})

it('waves above the head and holds things in front', () => {
  const top = (g: Gesture) => Math.max(...outline(g).points.map(p => p.y)), front = (g: Gesture) => Math.max(...outline(g).points.map(p => p.z))
  expect(top('wave')).toBeGreaterThan(top('idle') + .08)
  expect(front('hold')).toBeGreaterThan(front('idle') + .15)
  expect(front('reach')).toBeGreaterThan(front('hold'))
  const { person } = outline('hold'), hands = person.hands.getWorldPosition(new Vector3())
  expect(hands.z).toBeGreaterThan(.25)
  expect(hands.y).toBeGreaterThan(.8)
})

it('opens the legs to walk, and never sinks', () => {
  let widest = 0
  for (let i = 0; i < 8; i++) {
    const { points } = outline('idle', everyone[0], 1.4, i * .13), feet = points.filter(p => p.y < .12)
    widest = Math.max(widest, Math.max(...feet.map(p => p.z)) - Math.min(...feet.map(p => p.z)))
    expect(Math.min(...points.map(p => p.y))).toBeGreaterThan(-.06)
  }
  expect(widest).toBeGreaterThan(.45)
})
