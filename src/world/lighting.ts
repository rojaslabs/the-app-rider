import { Group, PointLight, SpotLight, Vector3 } from 'three'
import type { Pose } from '../core/contracts'

type Spot = { x: number, y: number, z: number }

// A handful of real lights hop between the lamps closest to the rider, plus the two of the bicycle.
export function createLighting(lanterns: readonly Spot[], fire: Spot, count = 4) {
  const root = new Group()
  const lights = Array.from({ length: count }, () => {
    const light = new PointLight('#ffc27a', 0, 17, 1.5)
    root.add(light)
    return { light, at: undefined as Spot | undefined, level: 0 }
  })
  const blaze = new PointLight('#ff8a3c', 0, 13, 1.6)
  blaze.position.set(fire.x, fire.y, fire.z)
  const beam = new SpotLight('#fff0cf', 0, 36, .36, .9, 1)
  const tail = new PointLight('#ff2a18', 0, 5, 1.5)
  root.add(blaze, beam, beam.target, tail)
  const ahead = new Vector3()
  let extra: readonly Spot[] = []
  return {
    root,
    // More lamps, on top of the ones that were always there.
    add(spots: readonly Spot[]) { extra = spots },
    update(dt: number, seconds: number, night: number, pose: Pose, ground: number, rear?: { at: Vector3, braking: boolean }) {
      const near = [...lanterns, ...extra].map(spot => ({ spot, d: Math.hypot(spot.x - pose.x, spot.z - pose.z) }))
        .sort((a, b) => a.d - b.d).slice(0, count).map(({ spot }) => spot)
      const free = near.filter(spot => !lights.some(({ at }) => at === spot))
      for (const lamp of lights) {
        // Fade out before moving, so nobody sees a light jump.
        const leaving = !lamp.at || !near.includes(lamp.at)
        lamp.level += ((leaving ? 0 : 1) - lamp.level) * (1 - Math.exp(-6 * dt))
        if (leaving && lamp.level < .03) {
          lamp.at = free.shift()
          if (lamp.at) lamp.light.position.set(lamp.at.x, lamp.at.y, lamp.at.z)
        }
        lamp.light.intensity = 46 * night * lamp.level
      }
      blaze.intensity = (2 + 24 * night) * (1 + .16 * Math.sin(seconds * 13) + .1 * Math.sin(seconds * 23))
      ahead.set(Math.sin(pose.yaw), 0, -Math.cos(pose.yaw))
      beam.position.set(pose.x + ahead.x * .75, ground + 1, pose.z + ahead.z * .75)
      beam.target.position.set(pose.x + ahead.x * 13, ground + .1, pose.z + ahead.z * 13)
      beam.intensity = 34 * Math.max(0, night - .1)
      if (rear) tail.position.set(rear.at.x - ahead.x * .4, rear.at.y, rear.at.z - ahead.z * .4)
      tail.intensity = rear ? (rear.braking ? 2.6 : 1) * Math.max(0, night - .1) : 0
    },
  }
}
