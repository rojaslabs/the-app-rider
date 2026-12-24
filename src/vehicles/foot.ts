import { Vector3 } from 'three'
import type { Stance } from './rider'

const point = (x: number, y: number, z: number) => new Vector3(x, y, z)
const ease = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u) }

// Standing, walking and running. `gait` blends from 0 (still) through 1 (walk) to 2 (run).
export function walking(phase: number, gait: number, time = 0): Stance {
  const move = Math.min(1, gait), run = Math.max(0, gait - 1)
  const stride = move * (.3 + .18 * run), lift = move * (.09 + .24 * run)
  const bob = move * (.022 + .035 * run) * Math.abs(Math.sin(phase))
  const breathe = .004 * Math.sin(time * 1.8) * (1 - move)
  const hip = point(0, .945 - .03 * move - .02 * run + bob, 0)
  const chest = point(0, hip.y + .455 - .02 * run + breathe, -.03 * move - .14 * run)
  const feet = [-1, 1].map((side, i) => {
    const p = phase + i * Math.PI
    return point(side * .105, .08 + lift * Math.max(0, -Math.sin(p)), -stride * Math.cos(p))
  }) as Stance['feet']
  const hands = [-1, 1].map((side, i) => {
    const swing = Math.cos(phase + i * Math.PI) * move
    return point(side * (.27 - .03 * run), .85 + .25 * run + bob + breathe - .06 * run * swing,
      .02 + swing * (.2 + .16 * run) - .1 * run)
  }) as Stance['hands']
  return { hip, chest, feet, hands }
}

const arc = (from: Vector3, over: Vector3, to: Vector3, t: number) =>
  from.clone().lerp(over, t).lerp(over.clone().lerp(to, t), t)

// Getting off (t: 0 to 1) or, played backwards, on. `side` is where the rider steps down.
export function dismount(seated: Stance, spot: Vector3, side: -1 | 1, t: number): Stance {
  const ground = walking(0, 0)
  for (const part of [ground.hip, ground.chest, ...ground.feet, ...ground.hands]) part.add(spot)
  const near = side < 0 ? 0 : 1, far = 1 - near
  const first = ease(t / .4), body = ease((t - .15) / .7), swing = ease((t - .25) / .65), arms = ease((t - .55) / .45)
  const feet = [new Vector3(), new Vector3()] as Stance['feet']
  // The near foot reaches the ground first, then the far leg swings over the back.
  feet[near]!.copy(arc(seated.feet[near]!, point(side * .4, .45, .05), ground.feet[near]!, first))
  feet[far]!.copy(arc(seated.feet[far]!, point(-side * .05, 1.45, .75), ground.feet[far]!, swing))
  const hip = seated.hip.clone().lerp(ground.hip, body)
  hip.y += .1 * Math.sin(Math.PI * body)
  const chest = seated.chest.clone().lerp(ground.chest, body)
  chest.z -= .18 * Math.sin(Math.PI * body)
  return {
    hip, chest, feet,
    hands: [0, 1].map(i => seated.hands[i]!.clone().lerp(ground.hands[i]!, arms)) as Stance['hands'],
  }
}
