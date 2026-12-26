import { DetailMaterial, FoliageMaterial, GrassMaterial, lampGlow, masonry, windowGlass } from './materials'
import { createSurfaceMaps } from './normals'
import { height } from './relief'
import {
  BoxGeometry, Color, ExtrudeGeometry, Shape, ConeGeometry, CylinderGeometry, DodecahedronGeometry, OctahedronGeometry,
  Euler, Group, InstancedMesh, Matrix4, MeshLambertMaterial, MeshStandardMaterial, IcosahedronGeometry, Quaternion, Vector2, Vector3,
} from 'three'

// Weathered block: a unit cube with worn edges and uneven faces.
function boulder(seed: number) {
  const block = new BoxGeometry(1, 1, 1, 2, 2, 2), at = block.attributes.position!
  for (let i = 0; i < at.count; i++) {
    const p = new Vector3().fromBufferAttribute(at, i), key = Math.round(p.x * 6) * 49 + Math.round(p.y * 6) * 7 + Math.round(p.z * 6)
    const noise = (k: number) => Math.sin(key * 12.9898 * k + seed * 78.233) * .5
    const round = Math.pow(Math.abs(p.x * 2) ** 5 + Math.abs(p.y * 2) ** 5 + Math.abs(p.z * 2) ** 5, .2) || 1
    p.divideScalar(round / Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) / 2 || 1)
    at.setXYZ(i, p.x + .075 * noise(1), p.y + .06 * noise(1.7), p.z + .075 * noise(2.3))
  }
  return block
}

// Clump of leaves: a ball with every corner pushed in or out, so no outline is a clean polygon.
function clump() {
  const ball = new IcosahedronGeometry(1), at = ball.attributes.position!
  for (let i = 0; i < at.count; i++) {
    const p = new Vector3().fromBufferAttribute(at, i), key = Math.round(p.x * 9) * 81 + Math.round(p.y * 9) * 9 + Math.round(p.z * 9)
    const push = (k: number) => Math.sin(key * 12.9898 * k)
    p.multiplyScalar(1 + .16 * push(1))
    at.setXYZ(i, p.x + .13 * push(1.7), p.y + .1 * push(2.3), p.z + .13 * push(2.9))
  }
  ball.computeVertexNormals()
  return ball
}

// Shapes and paints shared by every batch of scenery.
export function createKit() {
  const profile = new Shape()
  profile.moveTo(-.5, 0)
  profile.lineTo(0, 1)
  profile.lineTo(.5, 0)
  profile.closePath()
  const roof = new ExtrudeGeometry(profile, { bevelEnabled: false, depth: 1 })
  roof.translate(0, 0, -.5).rotateY(Math.PI / 2)
  const shapes = {
    fir: new ConeGeometry(1, 1, 7),
    aspen: clump(),
    brick: new BoxGeometry(),
    pane: new BoxGeometry(),
    box: new BoxGeometry(),
    tuft: new ConeGeometry(1, 1, 3, 1, true),
    bud: new OctahedronGeometry(),
    litter: new OctahedronGeometry(),
    leaf: new DodecahedronGeometry(1),
    cone: new ConeGeometry(1, 1, 8),
    pole: new CylinderGeometry(1, 1, 1, 8),
    glow: new BoxGeometry(),
    gable: roof,
    slab: boulder(1), crag: boulder(2),
  }
  const material = new MeshLambertMaterial({ flatShading: true })
  const detail = new DetailMaterial()
  const stoneMaps = createSurfaceMaps('stone', 128)
  const rock = new MeshStandardMaterial({
    roughness: .92, flatShading: true,
    normalMap: stoneMaps.normalMap, normalScale: new Vector2(.65, .65), roughnessMap: stoneMaps.roughnessMap,
  })
  rock.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rockRim = pow(1. - max(dot(normalize(normal), normalize(vViewPosition)), 0.), 3.2);
      outgoingLight += vec3(.34, .36, .4) * rockRim * .2;
      #include <opaque_fragment>
    `)
  }
  const finishes = {
    brick: masonry(), pane: windowGlass(), fir: new FoliageMaterial(), aspen: new FoliageMaterial(),
    tuft: new GrassMaterial(), bud: detail, litter: detail, glow: lampGlow(), slab: rock, crag: rock,
  }
  return { shapes, material, finishes }
}

export function painter(root: Group, { shapes, material, finishes } = createKit()) {
  const batches = new Map<string, { mesh: keyof typeof shapes, shadow: boolean, items: [Matrix4, Color][] }>()
  // `lay` tilts what is drawn with the ground, for benches, tables and anything else that would
  // otherwise stand on one leg on a hillside.
  function brush(x0 = 0, z0 = 0, yaw = 0, shadow = true, elevation = height({ x: x0, z: z0 }), lay = false) {
    const base = new Matrix4().makeRotationY(yaw)
    if (lay) {
      const e = .8, dx = height({ x: x0 + e, z: z0 }) - height({ x: x0 - e, z: z0 }), dz = height({ x: x0, z: z0 + e }) - height({ x: x0, z: z0 - e })
      base.premultiply(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(-dx, 2 * e, -dz).normalize())))
    }
    base.setPosition(x0, elevation, z0)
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
    for (const { mesh, shadow, items } of batches.values()) {
      const finish = mesh in finishes ? finishes[mesh as keyof typeof finishes] : material
      const batch = new InstancedMesh(shapes[mesh], finish, items.length)
      batch.name = mesh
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
// A brush for something small that follows the slope it stands on.
export const resting = (brush: Brush, x: number, z: number, yaw = 0) => brush(x, z, yaw, true, undefined, true)
