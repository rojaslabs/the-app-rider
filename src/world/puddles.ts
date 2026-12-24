import type { Camera, Scene, WebGLRenderer } from 'three'
import type { Point } from '../core/contracts'
import { climate } from './climate'
import { height } from './relief'
import { createEye, puddleLayer } from './vista/mirror'

// Puddles and wet asphalt mirror whatever stands around the rider. One picture serves them all: it is
// taken from below the street where the rider looks, and every puddle finds its own piece of it.
export function createPuddles() {
  const { texture, matrix, look } = createEye(puddleLayer, 720, 405, { reach: 140, soft: true, turn: 1 })
  climate.scene.value = texture
  climate.sceneView.value = matrix
  let level: number | undefined
  return {
    update(renderer: WebGLRenderer, scene: Scene, camera: Camera, rider: Point & { yaw: number }, wet: number, dt: number) {
      if (wet < .12) {
        climate.sceneOn.value = 0
        level = undefined
        return
      }
      const ahead = [0, 4, 9].map(d => height({ x: rider.x + Math.sin(rider.yaw) * d, z: rider.z - Math.cos(rider.yaw) * d }))
      const goal = (ahead[0]! + ahead[1]! + ahead[2]!) / 3
      level = level === undefined ? goal : level + (goal - level) * (1 - Math.exp(-6 * dt))
      climate.sceneLevel.value = level
      // The materials that read the picture are not in it, but they must not hold it while it is drawn.
      climate.scene.value = null
      const seen = look(renderer, scene, camera, level)
      climate.scene.value = texture
      climate.sceneOn.value = seen ? Math.min(1, (wet - .12) / .3) : 0
    },
  }
}
