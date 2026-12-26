import { expect, it } from 'vitest'
import { createRouter } from './routing'

it('routes along connected streets and joins nearby intersections', () => {
  const router = createRouter([
    { surface: 'street', points: [{ x: 0, z: 0 }, { x: 40, z: 0 }, { x: 80, z: 0 }] },
    { surface: 'street', points: [{ x: 80, z: 2 }, { x: 80, z: 40 }, { x: 80, z: 80 }] },
  ])
  const path = router.route({ x: 2, z: 3 }, { x: 78, z: 78 })
  expect(path.length).toBeGreaterThan(3)
  expect(path[0]).toEqual({ x: 2, z: 3 })
  expect(path[path.length - 1]).toEqual({ x: 78, z: 78 })
  // Must pass near the corner (80, 0) rather than cutting straight across diagonally.
  expect(path.some(p => Math.hypot(p.x - 80, p.z) < 6)).toBe(true)
})

it('falls back to a direct line for very short distances', () => {
  const router = createRouter([{ surface: 'street', points: [{ x: 0, z: 0 }, { x: 50, z: 0 }] }])
  const path = router.route({ x: 5, z: 2 }, { x: 12, z: 4 })
  expect(path).toEqual([{ x: 5, z: 2 }, { x: 12, z: 4 }])
})
