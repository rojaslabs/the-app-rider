import { turn, type Act, type Pose } from './folk'
import { reach, sit } from './play'

export type Activity = 'sunbathe' | 'sit' | 'bench' | 'play' | 'sandcastle' | 'volley' | 'stretch' | 'chat' | 'work'

// Activities that keep the person anchored on the ground/seat instead of turning towards passing bikes.
export const groundedActivities = new Set<Activity>(['sunbathe', 'sit', 'bench', 'sandcastle'])

// Builds a per-person skeletal `Act` for everyday life on the beach, in the parks, plazas and roadworks.
export function createActivity(kind: Activity, scale = 1): Act {
  if (kind === 'sunbathe') {
    return (pose: Pose, t: number) => {
      const breath = Math.sin(t * 1.45), lazy = Math.sin(t * .42)
      pose.turns.fill(0)
      pose.sink = -.76
      pose.shift = 0
      // Lying back on the sand, torso relaxed and head slightly propped up.
      turn(pose, 0, -Math.PI / 2 + .06, 0, 0)
      turn(pose, 1, .08 + .02 * breath, 0, 0)
      turn(pose, 2, .26 + .03 * breath, .22 * lazy, .04 * lazy)
      // Hands tucked comfortably behind the head (or one resting at the side depending on `pose.side`).
      if (pose.side > 0) {
        for (const [side, arm] of [[-1, 3], [1, 5]] as const) {
          turn(pose, arm, -2.55, 0, side * .58)
          turn(pose, arm + 1, -.65, 0, side * -1.45)
        }
      } else {
        turn(pose, 3, -2.45, 0, -.52)
        turn(pose, 4, -.6, 0, 1.35)
        turn(pose, 5, -.12, 0, .28)
        turn(pose, 6, -.22, 0, -.08)
      }
      // One leg stretched out, the other casually bent at the knee.
      const bent = pose.side > 0 ? 7 : 9, straight = pose.side > 0 ? 9 : 7
      turn(pose, straight, -.06, 0, pose.side * -.05)
      turn(pose, straight + 1, .04 + .02 * Math.sin(t * .7), 0, 0)
      turn(pose, bent, -.76, 0, pose.side * .12)
      turn(pose, bent + 1, 1.42 + .04 * lazy, 0, 0)
    }
  }

  if (kind === 'sit') {
    return (pose: Pose, t: number) => {
      const breath = Math.sin(t * 1.6), look = Math.sin(t * .38)
      pose.turns.fill(0)
      pose.sink = -.74
      pose.shift = 0
      turn(pose, 0, -.12, 0, 0)
      turn(pose, 1, .14 + .018 * breath, .06 * look, 0)
      turn(pose, 2, -.02, .36 * look, .04 * Math.sin(t * .6))
      // Sitting on the sand or grass with legs stretched forward above the ground and hands propping behind.
      for (const [side, arm, leg] of [[-1, 3, 7], [1, 5, 9]] as const) {
        turn(pose, leg, -1.52, side * .24, side * .12)
        turn(pose, leg + 1, .14 + .04 * side * Math.sin(t * .55), 0, 0)
        turn(pose, arm, .38, 0, side * .26)
        turn(pose, arm + 1, -.14, 0, side * -.08)
      }
    }
  }

  if (kind === 'bench') {
    return (pose: Pose, t: number) => {
      const breath = Math.sin(t * 1.5), look = Math.sin(t * .36)
      pose.turns.fill(0)
      sit(pose, .45, scale, t)
      turn(pose, 1, .05 + .015 * breath, .05 * look, 0)
      turn(pose, 2, -.02, .32 * look, .04 * Math.sin(t * .5))
      for (const [side, arm] of [[-1, 3], [1, 5]] as const) {
        turn(pose, arm, -.38, 0, side * .14)
        turn(pose, arm + 1, -.75, 0, side * -.28)
      }
    }
  }

  if (kind === 'sandcastle') {
    return (pose: Pose, t: number) => {
      const pat = Math.sin(t * 3.8), scoop = Math.cos(t * 1.9)
      pose.turns.fill(0)
      pose.sink = -.34 + .02 * Math.abs(pat)
      pose.shift = .02 * scoop
      turn(pose, 0, .12, .08 * scoop, 0)
      turn(pose, 1, .42 + .04 * pat, -.08 * scoop, 0)
      turn(pose, 2, .22 + .04 * pat, .16 * scoop, 0)
      for (const [side, leg] of [[-1, 7], [1, 9]] as const) {
        turn(pose, leg, -1.48, side * .18, side * .12)
        turn(pose, leg + 1, 1.98, 0, 0)
      }
      reach(pose, 0, -.14 + .04 * scoop, .84 + .05 * Math.max(0, pat), .38, -.75, -.5, -.2)
      reach(pose, 1, .14 + .04 * scoop, .84 + .05 * Math.max(0, -pat), .38, .75, -.5, -.2)
    }
  }

  if (kind === 'play') {
    return (pose: Pose, t: number) => {
      const step = t * 5.2, s = Math.sin(step), hop = Math.max(0, Math.sin(t * 2.6)) ** 3
      pose.turns.fill(0)
      pose.sink = -.05 + .14 * hop + .03 * Math.abs(Math.cos(step))
      pose.shift = .05 * s
      turn(pose, 0, 0, .28 * s, .08 * s)
      turn(pose, 1, .06, -.32 * s, -.1 * s)
      turn(pose, 2, -.08, .22 * s, .12 * s)
      for (const [side, leg] of [[-1, 7], [1, 9]] as const) {
        const lift = Math.max(0, side * s)
        turn(pose, leg, -.72 * lift - .22 - .25 * hop, 0, side * .1)
        turn(pose, leg + 1, .92 * lift + .28 + .4 * hop, 0, 0)
      }
      reach(pose, 0, -.36 - .06 * s, 1.54 + .14 * s + .1 * hop, .14, -1, -.2, -.2)
      reach(pose, 1, .36 - .06 * s, 1.54 - .14 * s + .1 * hop, .14, 1, -.2, -.2)
    }
  }

  if (kind === 'volley') {
    return (pose: Pose, t: number) => {
      // Rhythmic ready bounce synced to the 2.8 s beach-volleyball rally: jump peaks right at cycle = 0.
      const cycle = ((t % 2.8) + 2.8) % 2.8 / 2.8
      const dist = Math.min(cycle, 1 - cycle)
      const jump = dist < .18 ? Math.cos((dist / .18) * (Math.PI / 2)) : 0
      const bounce = Math.sin(t * 4.4)
      pose.turns.fill(0)
      pose.sink = -.02 + .28 * jump + .02 * bounce
      pose.shift = .03 * Math.sin(t * 2.2)
      turn(pose, 0, .06 * (1 - jump), 0, 0)
      turn(pose, 1, .16 * (1 - jump) - .08 * jump, 0, 0)
      turn(pose, 2, -.22 - .18 * jump, .14 * Math.sin(t * 1.4), 0)
      for (const [side, leg] of [[-1, 7], [1, 9]] as const) {
        turn(pose, leg, -.36 * (1 - jump) - .1 * jump, side * .12, side * .08)
        turn(pose, leg + 1, .64 * (1 - jump) + .22 * jump, 0, 0)
      }
      if (jump > .08) {
        reach(pose, 0, -.12, 1.74 + .12 * jump, .26, -.7, -.2, .3)
        reach(pose, 1, .12, 1.74 + .12 * jump, .26, .7, -.2, .3)
      } else {
        reach(pose, 0, -.2, 1.06 + .04 * bounce, .36, -.85, -.4, -.2)
        reach(pose, 1, .2, 1.06 + .04 * bounce, .36, .85, -.4, -.2)
      }
    }
  }

  if (kind === 'stretch') {
    return (pose: Pose, t: number) => {
      const phase = (Math.sin(t * .95) + 1) * .5, bend = Math.sin(t * .475) * .16
      pose.turns.fill(0)
      pose.sink = -.04 * (1 - phase)
      pose.shift = .03 * Math.sin(t * .475)
      turn(pose, 0, 0, 0, -.04 * Math.sin(t * .475))
      turn(pose, 1, -.04 * phase, 0, bend)
      turn(pose, 2, -.08 * phase, 0, bend * .5)
      for (const [side, leg] of [[-1, 7], [1, 9]] as const) {
        turn(pose, leg, -.06, side * .14, side * .12)
        turn(pose, leg + 1, .12, 0, 0)
      }
      const armY = 1.08 + .64 * phase, armX = .42 - .22 * phase
      reach(pose, 0, -armX, armY, .12, -1, 0, -.2)
      reach(pose, 1, armX, armY, .12, 1, 0, -.2)
    }
  }

  if (kind === 'work') {
    return (pose: Pose, t: number) => {
      // Rhythmic shoveling / tamping action beside the roadworks pit.
      const stroke = Math.sin(t * 2.8), dig = (stroke + 1) * .5
      pose.turns.fill(0)
      pose.sink = -.03 + .05 * dig
      pose.shift = .02 * stroke
      turn(pose, 0, .08, -.12 * stroke, 0)
      turn(pose, 1, .36 - .24 * dig, .16 * stroke, 0)
      turn(pose, 2, .22 - .12 * dig, -.08 * stroke, 0)
      for (const [side, leg] of [[-1, 7], [1, 9]] as const) {
        turn(pose, leg, -.36 + .12 * dig, side * .15, side * .08)
        turn(pose, leg + 1, .64 - .2 * dig, 0, 0)
      }
      reach(pose, 0, -.12 + .06 * stroke, .92 + .24 * dig, .38, -.8, -.4, -.2)
      reach(pose, 1, .14 + .04 * stroke, 1.02 + .18 * dig, .32, .8, -.4, -.2)
    }
  }

  // 'chat': expressive conversational gestures & nodding.
  return (pose: Pose, t: number) => {
    const talk = Math.sin(t * 3.1), nod = Math.sin(t * 2.3), sway = Math.sin(t * .7)
    pose.turns[1 * 3 + 1]! += .08 * sway
    pose.turns[2 * 3]! += .06 * Math.max(0, nod)
    pose.turns[2 * 3 + 1]! += .14 * Math.sin(t * .85)
    reach(pose, 0, -.24 - .05 * talk, 1.14 + .08 * Math.max(0, talk), .32, -.85, -.45, -.2)
    reach(pose, 1, .24 + .04 * Math.cos(t * 2.1), 1.1 + .06 * Math.max(0, -talk), .28, .85, -.5, -.2)
  }
}
