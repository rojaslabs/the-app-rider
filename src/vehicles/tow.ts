import type { Controls, Point, Pose, Tail as Anchor, Terrain } from '../core/contracts'

// Everything worth adjusting by playing. Metres, seconds and radians.
export const towing = {
  rope: 1.6, // from the tail of the vehicle to the loose end
  reach: 2.5, // how close to the loose end a hand can catch it
  trail: 1.95, // from the tail to the rider once settled
  aside: -.4, // a little to the left of the wake, so the rope is in sight
  sway: 1.2, // how far A and D move to each side of the wake
  swayPace: 2.6, // how quickly, 1/s
  open: .13, // drift outwards per m/s² of the bend
  mostOpen: .55,
  stiffness: 7.5, damping: 5.4, // of the pull towards that spot, 1/s² and 1/s
  pull: 9, // strongest pull, m/s²
  check: 15, // strongest braking when coming in too fast
  settle: .8, // seconds for the pull to come in full after grabbing
  tilt: 1.45, // too far off the wake...
  patience: 1, // ...for this long, and the hand slips
  snap: 6, // rope longer than this slips too
  stall: .6, // the vehicle has stopped below this speed, m/s
  rest: 1, // before another grab
  hand: .25, // for the arm to reach out and to come back
  lurch: 3.4, // wobble when it slips, as the speed of a knock in m/s
} as const

const clamp = (x: number, most: number) => Math.max(-most, Math.min(most, x))
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
type Tail = { -readonly [K in keyof Anchor]: Anchor[K] }
// What one step of holding on did. `slipped` when the rope got away, after a knock if `blocked`.
export type Hang = { pose: Pose, lateral: number, slipped: boolean, blocked: boolean }

// Holding on to a rope behind something that moves. `offer` tells where its tail is. By the time it
// is used that is one frame old, so during the step the tail moves on by itself.
export function createTow() {
  let tail: Tail | undefined, seen: Tail | undefined, last: Tail | undefined, lapse = 0, bend = 0
  let held = false, wait = 0, grip = 0, strain = 0, hold = 0, hand: 0 | 1 = 1
  let vx = 0, vz = 0, side = 0, open = 0, across = 0

  function offer(next?: Anchor) {
    // How fast it turns, from one offer to the next.
    const same = next && last && lapse > 0 && Math.hypot(next.x - last.x, next.z - last.z) < 3
    bend = same ? bend + (turned(next.yaw - last!.yaw) / lapse - bend) * (1 - Math.exp(-14 * lapse)) : 0
    last = next && { ...next }
    tail = next && { ...next }
    lapse = 0
  }
  // To the right of the wake, and behind the tail.
  const place = (p: Point, a: Tail) => {
    const dx = p.x - a.x, dz = p.z - a.z
    return { side: dx * Math.cos(a.yaw) + dz * Math.sin(a.yaw), back: -dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw) }
  }
  function within(p: Point) {
    if (!tail || wait > 0 || tail.speed < towing.stall) return false
    const at = place(p, tail)
    return Math.hypot(at.side, at.back - (tail.rope ?? towing.rope)) < towing.reach
  }
  function drop() {
    held = false
    wait = towing.rest
  }

  // Undefined while riding alone. `aside` is what the load pushes sideways, in m/s.
  function step(dt: number, from: Pose, { grab, steer, brake }: Controls, world: Terrain, aside: number): Hang | undefined {
    lapse += dt
    wait = Math.max(0, wait - dt)
    seen = tail ?? seen
    hold = Math.max(0, Math.min(1, hold + dt / towing.hand * (held ? 1 : -1)))
    if (held && (!grab || brake)) drop()
    if (held && !tail) {
      drop()
      return { pose: from, lateral: 0, slipped: true, blocked: false }
    }
    if (!held) {
      if (!dt || !grab || brake || !within(from)) return
      const at = place(from, tail!)
      held = true
      strain = grip = open = 0
      vx = Math.sin(from.yaw) * from.speed
      vz = -Math.cos(from.yaw) * from.speed
      side = clamp(at.side, towing.sway)
      // The hand closest to the rope takes it.
      hand = at.side > .15 ? 0 : 1
    }
    const a = tail!, { trail = towing.trail, rail = Infinity } = a, sway = Math.min(towing.sway, rail), steps = Math.ceil(dt * 120 - 1e-6), h = dt / steps
    let { x, z, yaw } = from, blocked = false
    for (let i = 0; i < steps && !blocked; i++) {
      a.yaw += bend * h / 2
      a.x += Math.sin(a.yaw) * a.speed * h
      a.z -= Math.cos(a.yaw) * a.speed * h
      a.yaw += bend * h / 2
      grip = Math.min(1, grip + h / towing.settle)
      side += (steer * sway + (1 - Math.abs(steer)) * towing.aside - side) * (1 - Math.exp(-towing.swayPace * h)) + aside * h
      open += (clamp(-bend * a.speed * towing.open, towing.mostOpen) - open) * (1 - Math.exp(-3 * h))
      // The spot to be in, relative to the tail, and how fast it moves: along with it and around it.
      const sx = Math.sin(a.yaw), sz = -Math.cos(a.yaw), off = side + open
      const rx = -sx * trail - sz * off, rz = -sz * trail + sx * off
      // Coming in faster than the vehicle, the rider holds back at once.
      const closing = (vx - sx * a.speed) * sx + (vz - sz * a.speed) * sz > .5
      const spring = towing.stiffness * grip, damper = towing.damping * (closing ? 1 : .35 + .65 * grip)
      const ax = spring * (a.x + rx - x) + damper * (sx * a.speed - bend * rz - vx)
      const az = spring * (a.z + rz - z) + damper * (sz * a.speed + bend * rx - vz)
      const most = closing ? towing.check : towing.pull, share = most / Math.max(most, Math.hypot(ax, az))
      vx += ax * share * h
      vz += az * share * h
      const next = world.resolve({ x, z }, { x: x + vx * h, z: z + vz * h }, .45)
      ;({ x, z } = next.position)
      blocked = next.blocked
      // The wheels point where the bicycle goes.
      if (Math.hypot(vx, vz) > .5) yaw += turned(Math.atan2(vx, -vz) - yaw) * (1 - Math.exp(-11 * h))
    }
    const at = place({ x, z }, a), speed = Math.max(0, vx * Math.sin(yaw) - vz * Math.cos(yaw))
    across = at.side
    strain = Math.abs(at.side) > towing.tilt ? strain + dt : 0
    const slipped = blocked || strain > towing.patience || Math.hypot(at.side, at.back) > towing.snap || a.speed < towing.stall
    if (slipped) drop()
    return { pose: { x, z, yaw, speed: blocked ? speed * .4 : speed }, lateral: at.side, slipped, blocked }
  }
  return {
    offer, step, drop,
    // Close enough to take the rope, with a free hand.
    ready: (p: Point) => !held && within(p),
    // How far the arm has reached out, which one, and where to: the knot of a rope, or the piece of a
    // bar right in front of that hand.
    get arm() {
      if (!seen || hold <= 0) return
      const { x, z, yaw, height, rail, rope = towing.rope } = seen, off = rail ? clamp(across + (hand ? .24 : -.24), rail) : 0, back = rail ? rope : 0
      return { hold: hold * hold * (3 - 2 * hold), hand, at: { x: x + Math.cos(yaw) * off - Math.sin(yaw) * back, z: z + Math.sin(yaw) * off + Math.cos(yaw) * back, ...(height === undefined ? {} : { height }) } }
    },
  }
}
