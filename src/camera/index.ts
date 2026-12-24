import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import type { CameraRig } from '../core/contracts'

export function createCamera(): CameraRig {
  const camera = new PerspectiveCamera(54, 1, 0.1, 3400)
  let heading: number | undefined
  let distance = 5
  let speed = 0
  let elevation = 0
  let slope = 0
  let yaw = 0
  let bend = 0
  let rise = 0
  // Somewhere else to look from: how much of it there is, 0..1, and where it stands now.
  let shot: { from: Vector3, at: Vector3 } | undefined, away = 0, pace = 0
  const spot = new Vector3(), focus = new Vector3(), turn = new Quaternion(), look = new Matrix4()
  return {
    camera,
    stage(next) {
      if (next !== shot) pace = 0
      shot = next
    },
    follow(dt, pose, terrain) {
      const first = heading === undefined
      heading ??= pose.yaw
      const delta = pose.yaw - heading
      heading += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-8 * dt))
      // Tilt slightly into fast corners.
      const swing = first || !dt ? 0 : Math.atan2(Math.sin(pose.yaw - yaw), Math.cos(pose.yaw - yaw)) / dt
      yaw = pose.yaw
      const tilt = Math.max(-.06, Math.min(.06, swing * pose.speed * .006))
      bend += (tilt - bend) * (1 - Math.exp(-4 * dt))
      const east = Math.sin(heading)
      const north = Math.cos(heading)
      const along = (d: number) => ({ x: pose.x + east * d, z: pose.z - north * d })
      // Average the ground along the bicycle so a kerb is a ramp, not a jolt.
      const floor = terrain ? [-1.2, -.6, 0, .6, 1.2].reduce((sum, d) => sum + terrain.height(along(d)), 0) / 5 : 0
      const preview = (terrain?.height(along(5)) ?? 0) - floor
      const smooth = (rate: number) => first ? 1 : 1 - Math.exp(-rate * dt)
      elevation += (floor - elevation) * smooth(10)
      slope += (Math.max(-1, Math.min(1, preview)) - slope) * smooth(5)

      speed += (Math.min(1, Math.abs(pose.speed) / 10) - speed) * smooth(3)
      const fov = 53 + speed * 8
      if (Math.abs(camera.fov - fov) > .01) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
      const length = 5 + .5 * speed

      // Move in front of a wall behind the rider. A sweep may slide: measure only backwards.
      const sweep = terrain?.resolve(pose, along(-length), .22)
      let reach = length
      if (sweep?.blocked) {
        const back = (pose.x - sweep.position.x) * east + (sweep.position.z - pose.z) * north
        reach = Math.max(length * .5, Math.min(length, back - .2))
      }
      distance += (reach - distance) * smooth(reach < distance ? 10 : 2.5)
      const behind = along(-distance)
      const ground = terrain?.height(behind) ?? 0
      // On the way down the hill behind is higher than the rider: clear it without copying its lumps.
      rise += (ground - rise) * smooth(6)
      const chase = elevation + 2.48 - .32 * slope + .08 * (length - distance), over = rise + 1.5 - chase
      // Blend from one height to the other: a plain maximum would kink where they cross.
      const y = Math.max(ground + 1.05, chase + .5 * (over + Math.hypot(over, .3)))
      camera.position.set(behind.x, y, behind.z)
      // Leave space below the rear tyre while keeping distant ridges in frame.
      const pitch = Math.max(.205 - .085 * slope, Math.atan2(y - elevation, distance - .85) - .32)
      camera.lookAt(behind.x + east, y - Math.tan(pitch), behind.z - north)
      camera.rotateZ(-bend)

      away = Math.max(0, Math.min(1, away + (shot ? dt / .9 : -dt / .7)))
      if (!away) return
      if (shot) {
        // The first one is reached from the saddle; from one to the next it glides.
        pace = Math.min(3.6, pace + 7 * dt)
        const glide = away <= dt / .9 ? 1 : 1 - Math.exp(-pace * dt)
        spot.lerp(shot.from, glide)
        focus.lerp(shot.at, glide)
      }
      const blend = away * away * (3 - 2 * away)
      turn.setFromRotationMatrix(look.lookAt(spot, focus, camera.up))
      camera.position.lerp(spot, blend)
      camera.quaternion.slerp(turn, blend)
    },
  }
}
