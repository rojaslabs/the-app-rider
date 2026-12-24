import { InstancedMesh, Matrix4, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { createChanges } from './changes'
import { terrain } from './terrain'

const near = { x: 0, z: 6 }, far = { x: 60, z: 790 }
// How many copies of a thing can be seen.
function count(changes: ReturnType<typeof createChanges>, name: string) {
  let seen = 0
  const matrix = new Matrix4(), size = new Vector3()
  changes.root.traverseVisible(node => {
    if (!(node instanceof InstancedMesh) || node.name !== name) return
    for (let i = 0; i < node.count; i++) {
      node.getMatrixAt(i, matrix)
      if (size.setFromMatrixScale(matrix).x > .01) seen++
    }
  })
  return seen
}

it('leaves the bakery cold and empty until the flour arrives', () => {
  const changes = createChanges(terrain)
  for (const completed of [[], ['rolls']]) {
    changes.show(completed)
    changes.update(10, near)
    expect(changes.root.children).toHaveLength(0)
    expect(changes.lamps).toHaveLength(0)
  }
})

it('starts with everything in place when the game is loaded', () => {
  const changes = createChanges(terrain)
  changes.show(['rolls', 'flour'])
  changes.update(0, near)
  expect(count(changes, 'bread')).toBe(54)
  expect(count(changes, 'smoke')).toBeGreaterThan(15)
  expect(changes.lamps).toHaveLength(1)
  for (const lamp of changes.lamps) expect(lamp.y).toBeGreaterThan(terrain.height(lamp) + 1)
})

it('builds a change when the rider comes close, and hides it from afar', () => {
  const changes = createChanges(terrain)
  changes.show(['rolls', 'flour'])
  changes.update(0, far)
  expect(changes.root.children).toHaveLength(0)
  changes.update(1, near)
  expect(count(changes, 'bread')).toBe(54)
  changes.update(2, far)
  expect(count(changes, 'bread')).toBe(0)
  expect(changes.lamps).toHaveLength(0)
  changes.update(3, near)
  expect(count(changes, 'bread')).toBe(54)
  expect(changes.root.children).toHaveLength(1)
})

it('is seen happening little by little, and goes away when the chain starts over', () => {
  const changes = createChanges(terrain)
  changes.show(['rolls'])
  changes.update(100, near)
  changes.show(['rolls', 'flour'], true)
  let bread = -1, smoke = -1
  for (const t of [0, .5, 1, 2, 4, 8]) {
    changes.update(100 + t, near)
    const now = [count(changes, 'bread'), count(changes, 'smoke')] as const
    if (!t) expect(now).toEqual([0, 0])
    expect(now[0]).toBeGreaterThanOrEqual(bread)
    expect(now[1]).toBeGreaterThanOrEqual(smoke - 1)
    ;[bread, smoke] = now
  }
  expect(bread).toBe(54)
  // Asking again for the same does not start it again.
  changes.show(['rolls', 'flour'], true)
  changes.update(108.1, near)
  expect(count(changes, 'bread')).toBe(54)
  changes.show([])
  changes.update(109, near)
  expect(changes.root.children).toHaveLength(0)
})

it('knows how far each change is and where to look at it from', () => {
  const changes = createChanges(terrain)
  expect(changes.distance('bakery', near)).toBeLessThan(15)
  expect(changes.distance('bakery', far)).toBeGreaterThan(500)
  expect(changes.distance(undefined, near)).toBeUndefined()
  expect(changes.view(undefined)).toBeUndefined()
  expect(changes.view('bakery')!.from.y).toBeGreaterThan(terrain.height(changes.view('bakery')!.from) + 1)
})
