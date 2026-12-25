import type { Pose, Tail } from '../core/contracts'

// Everything worth adjusting by playing. Metres, seconds and m/s.
export const drafting = {
  from: 3, to: 9, // behind the box
  aside: 1, // from the middle of its wake
  fade: .5, // to come in, and to go
  top: 12, // how fast legs can go in still air
  drag: .35, // what is left of the resistance of the air
  least: 4, // slower than this, a box moves no air worth mentioning
  keep: 4.4, // where whoever goes on pedalling ends up, instead of on the bumper
  check: 9, // how hard the rider may hold back for that, m/s²
} as const

// What the shelter does to one step: `cap` is the speed that keeps the distance to the box.
export type Still = Readonly<{ strength: number, cap: number }>
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

// Riding in the still air behind something tall. `offer` tells where its tail is, as in tow.ts.
export function createDraft() {
  let tail: Tail | undefined, yaw = 0, x = 0, z = 0, known = false, lapse = 0, bend = 0, level = 0
  const still = { strength: 0, cap: Infinity }
  function offer(next?: Tail) {
    tail = next
    if (!next) { known = false; return }
    const same = known && lapse > 0 && Math.hypot(next.x - x, next.z - z) < 3
    bend = same ? bend + (turned(next.yaw - yaw) / lapse - bend) * (1 - Math.exp(-8 * lapse)) : 0
    ;({ x, z, yaw } = next)
    known = true
    lapse = 0
  }
  function step(dt: number, p: Pose, free = true): Still {
    lapse += dt
    let inside = false
    still.cap = Infinity
    if (tail && free && tail.speed > drafting.least) {
      const dx = p.x - tail.x, dz = p.z - tail.z, sin = Math.sin(tail.yaw), cos = Math.cos(tail.yaw), back = dz * cos - dx * sin
      // The wake lies along the way the box came, which in a bend is not straight behind it.
      const side = dx * cos + dz * sin - bend / tail.speed * back * back / 2, along = Math.cos(p.yaw - tail.yaw) > .7
      inside = along && back >= drafting.from && back <= drafting.to && Math.abs(side) <= drafting.aside
      if (along && back > 0 && back <= drafting.to && Math.abs(side) <= drafting.aside) still.cap = Math.max(0, tail.speed + back - drafting.keep)
    }
    level = Math.max(0, Math.min(1, level + dt / drafting.fade * (inside ? 1 : -1)))
    still.strength = level * level * (3 - 2 * level)
    return still
  }
  return { offer, step }
}
