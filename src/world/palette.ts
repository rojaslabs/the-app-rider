import { height } from './relief'
import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, OctahedronGeometry,
  Euler, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3,
} from 'three'

export function painter(root: Group) {
  const shapes = {
    box: new BoxGeometry(),
    tuft: new ConeGeometry(1, 1, 3, 1, true),
    bud: new OctahedronGeometry(),
    leaf: new DodecahedronGeometry(1),
    cone: new ConeGeometry(1, 1, 8),
    pole: new CylinderGeometry(1, 1, 1, 8),
    gable: new CylinderGeometry(1, 1, 1, 3),
  }
  const batches = new Map<string, { mesh: keyof typeof shapes, shadow: boolean, items: [Matrix4, Color][] }>()
  function brush(x0 = 0, z0 = 0, yaw = 0, shadow = true, elevation = height({ x: x0, z: z0 })) {
    const base = new Matrix4().makeRotationY(yaw).setPosition(x0, elevation, z0)
    return (mesh: keyof typeof shapes, color: string, x: number, y: number, z: number,
      w: number, h: number, d: number, ry = 0, rx = 0, rz = 0) => {
      const key = mesh + shadow
      if (!batches.has(key)) batches.set(key, { mesh, shadow, items: [] })
      const transform = new Matrix4().compose(new Vector3(x, y, z),
        new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')), new Vector3(w, h, d))
      batches.get(key)!.items.push([transform.premultiply(base), new Color(color)])
    }
  }
  function finish() {
    const material = new MeshLambertMaterial({ flatShading: true })
    for (const { mesh, shadow, items } of batches.values()) {
      const batch = new InstancedMesh(shapes[mesh], material, items.length)
      batch.castShadow = shadow
      batch.receiveShadow = true
      items.forEach(([matrix, color], index) => {
        batch.setMatrixAt(index, matrix)
        batch.setColorAt(index, color)
      })
      root.add(batch)
    }
  }
  return { brush, finish }
}
export type Brush = ReturnType<typeof painter>['brush']
