import { expect, it } from 'vitest'
import { loads } from '../../src/vehicles/cargo'
import { createMotion } from '../../src/vehicles/motion'
import { height } from '../../src/world/relief'
import { routes } from '../../src/world/roads'

it('climbs every road and trail with the heaviest load, both ways', () => {
  for (const route of routes) for (const way of [1, -1]) {
    const motion = createMotion(), points = way > 0 ? route.points : [...route.points].reverse(), ys = points.map(p => height(p))
    let s = 0, speed = 0, stuck = 0
    const along = (i: number) => Math.abs(points[i]!.s - points[0]!.s), end = along(points.length - 1)
    let i = 1
    while (s < end - .5 && stuck < 3) {
      while (i < points.length - 1 && along(i) < s) i++
      const grade = (ys[i]! - ys[i - 1]!) / (along(i) - along(i - 1))
      const move = motion.advance(.05, speed, { throttle: 1, steer: 0, brake: false }, route.surface, grade, 0, loads.heavy)
      speed = move.speed
      s += move.distance
      stuck = move.distance < .01 ? stuck + .05 : 0
    }
    expect(stuck, `${route.name} ${way} s=${s.toFixed(0)}`).toBeLessThan(3)
  }
})
