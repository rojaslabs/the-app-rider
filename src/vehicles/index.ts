import type { Bus } from '../core/bus'
import type { Driver, Pose, Vehicle } from '../core/contracts'
import { createModel } from './model'

export function createDriver(vehicle: Vehicle, pose: Pose, bus: Bus): Driver {
  const bike = vehicle === 'bike'
  const limit = bike ? 7 : 12
  const { model, animate } = createModel(bike)
  let { x, z, yaw, speed } = pose
  let clearDistance = Infinity
  model.position.set(x, 0, z)
  model.rotation.y = -yaw
  return {
    model,
    step(dt, { throttle, steer, brake }, world) {
      const target = brake ? 0 : throttle * (throttle < 0 ? 2.5 : limit)
      const rate = brake || target * speed < 0 ? 16 : !target ? 3 : bike ? 4 : 6
      speed += Math.max(-rate * dt, Math.min(rate * dt, target - speed))
      yaw += steer * dt * (2.45 - .075 * Math.abs(speed))
      const dx = Math.sin(yaw) * speed * dt
      const dz = -Math.cos(yaw) * speed * dt
      const from = { x, z }
      if (speed && dt) {
        let result = world.resolve(from, { x: x + dx, z: z + dz }, .45, vehicle)
        const blocked = result.blocked
        if (blocked) {
          // Preserve terrain-provided sliding. Try axis sweeps only on full rejection.
          if (result.position.x === x && result.position.z === z) {
            const axes = [{ x: x + dx, z }, { x, z: z + dz }]
            if (Math.abs(dz) > Math.abs(dx)) axes.reverse()
            for (const to of axes) {
              if (Math.hypot(to.x - x, to.z - z) < .05 * Math.abs(speed * dt)) continue
              const slide = world.resolve(from, to, .45, vehicle)
              if (!slide.blocked) {
                result = slide
                break
              }
            }
          }
          const moved = Math.hypot(result.position.x - x, result.position.z - z)
          speed = moved < 1e-7 ? 0 : Math.sign(speed) * Math.min(2, Math.abs(speed))
          if (clearDistance >= .2) bus.emit('collision', result.position)
        }
        // Shorter steps after braking can inch closer to the same boundary.
        clearDistance = blocked ? 0 : clearDistance + Math.hypot(dx, dz)
        x = result.position.x
        z = result.position.z
      }
      model.position.set(x, world.height({ x, z }), z)
      model.rotation.y = -yaw
      animate(dt, speed, steer)
      return { x, z, yaw, speed }
    },
  }
}

