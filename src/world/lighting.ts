import { Group, PointLight, SpotLight, Vector3 } from 'three'
import type { Pose } from '../core/contracts'

// `power` is the share of the usual light, and `aside` how many metres farther than it is it counts when
// there are not enough lights for every lamp.
export type Lamp = { x: number, y: number, z: number, power?: number, aside?: number }
type Spot = Lamp & { fire?: boolean }

// A handful of real lights hop between the lamps closest to the rider, plus the two of the bicycle.
// By day none of them exists: every pixel would pay for lights that nobody sees.
export function createLighting(lanterns: readonly Spot[], fire: Spot, count = 4) {
  const steady: readonly Spot[] = [...lanterns, { x: fire.x, y: fire.y, z: fire.z, fire: true }]
  const root = new Group()
  const lights = Array.from({ length: count }, () => {
    const light = new PointLight('#ffc27a', 0, 17, 1.5)
    root.add(light)
    return { light, at: undefined as Spot | undefined, level: 0 }
  })
  const beam = new SpotLight('#fff0cf', 0, 36, .36, .9, 1)
  const tail = new PointLight('#ff2a18', 0, 5, 1.5)
  root.add(beam, beam.target, tail)
  const ahead = new Vector3()
  let extra: readonly Spot[] = []
  return {
    root,
    // More lamps, on top of the ones that were always there.
    add(spots: readonly Spot[]) { extra = spots },
    update(dt: number, seconds: number, night: number, pose: Pose, ground: number, rear?: { at: Vector3, braking: boolean }) {
      root.visible = night > .01
      if (!root.visible) return
      const near = [...steady, ...extra].map(spot => ({ spot, d: Math.hypot(spot.x - pose.x, spot.z - pose.z) + (spot.aside ?? 0) }))
        .sort((a, b) => a.d - b.d).slice(0, count).map(({ spot }) => spot)
      const free = near.filter(spot => !lights.some(({ at }) => at === spot))
      for (const lamp of lights) {
        // Fade out before moving, so nobody sees a light jump.
        const leaving = !lamp.at || !near.includes(lamp.at)
        lamp.level += ((leaving ? 0 : 1) - lamp.level) * (1 - Math.exp(-6 * dt))
        if (leaving && lamp.level < .03) {
          lamp.at = free.shift()
          if (lamp.at) {
            lamp.light.position.set(lamp.at.x, lamp.at.y, lamp.at.z)
            lamp.light.color.set(lamp.at.fire ? '#ff8a3c' : '#ffc27a')
          }
        }
        lamp.light.intensity = (lamp.at?.fire ? 26 + 4.2 * Math.sin(seconds * 13) + 2.6 * Math.sin(seconds * 23) : 46 * (lamp.at?.power ?? 1)) * night * lamp.level
      }
      ahead.set(Math.sin(pose.yaw), 0, -Math.cos(pose.yaw))
      beam.position.set(pose.x + ahead.x * .75, ground + 1, pose.z + ahead.z * .75)
      beam.target.position.set(pose.x + ahead.x * 13, ground + .1, pose.z + ahead.z * 13)
      beam.intensity = 34 * Math.max(0, night - .1)
      if (rear) tail.position.set(rear.at.x - ahead.x * .4, rear.at.y, rear.at.z - ahead.z * .4)
      tail.intensity = rear ? (rear.braking ? 2.6 : 1) * Math.max(0, night - .1) : 0
    },
  }
}
