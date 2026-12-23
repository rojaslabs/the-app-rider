import type { Bus } from '../core/bus'
import type { DriveFeedback, Driver, Pose, Vehicle } from '../core/contracts'
import { contact } from './contact'
import { createMotion } from './motion'
import { createModel } from './model'

export function createDriver(vehicle: Vehicle, pose: Pose, bus: Bus): Driver {
  const bike = vehicle === 'bike'
  const motion = createMotion(vehicle)
  let feedback: DriveFeedback = { effort: 0, braking: false }
  const { model, animate } = createModel(bike)
  let { x, z, yaw, speed } = pose
  let clearDistance = Infinity
  model.position.set(x, 0, z)
  model.rotation.y = -yaw
  return {
    model,
    get feedback() { return feedback },
    step(dt, controls, world) {
      const start = contact(world, { x, z }, yaw)
      const move = motion.advance(dt, speed, controls, world.surface({ x, z }), start.grade)
      feedback = { effort: move.effort, braking: move.braking }
      speed = move.speed
      const heading = yaw + move.turn / 2
      yaw += move.turn
      const dx = Math.sin(heading) * move.distance
      const dz = -Math.cos(heading) * move.distance
      const from = { x, z }
      if (move.distance) {
        let result = world.resolve(from, { x: x + dx, z: z + dz }, .45, vehicle)
        const blocked = result.blocked
        if (blocked) {
          // Preserve terrain-provided sliding. Try axis sweeps only on full rejection.
          if (result.position.x === x && result.position.z === z) {
            const axes = [{ x: x + dx, z }, { x, z: z + dz }]
            if (Math.abs(dz) > Math.abs(dx)) axes.reverse()
            for (const to of axes) {
              if (Math.hypot(to.x - x, to.z - z) < .05 * Math.abs(move.distance)) continue
              const slide = world.resolve(from, to, .45, vehicle)
              if (!slide.blocked) {
                result = slide
                break
              }
            }
          }
          const moved = Math.hypot(result.position.x - x, result.position.z - z)
          speed = moved < 1e-7 ? 0 : Math.sign(speed) * Math.min(2, Math.abs(speed))
          motion.cutPower()
          feedback = { effort: 0, braking: true }
          if (clearDistance >= .2) bus.emit('collision', result.position)
        }
        // Shorter steps after braking can inch closer to the same boundary.
        clearDistance = blocked ? 0 : clearDistance + Math.hypot(dx, dz)
        x = result.position.x
        z = result.position.z
      }
      const ground = move.distance || move.turn ? contact(world, { x, z }, yaw) : start
      feedback = { ...feedback, surface: world.surface({ x, z }), grade: ground.grade }
      model.position.set(x, ground.height, z)
      model.rotation.set(ground.pitch, -yaw, ground.bank, 'YXZ')
      animate(dt, speed, move.steering, move.phase, feedback, (x - from.x) * Math.sin(heading) - (z - from.z) * Math.cos(heading))
      return { x, z, yaw, speed }
    },
  }
}
