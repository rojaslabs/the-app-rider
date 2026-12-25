import { Box3, Bone, CanvasTexture, MeshLambertMaterial, SkinnedMesh, Skeleton, Sphere, SRGBColorSpace, Vector3, type BufferGeometry, type Object3D } from 'three'
import { loft } from '../shapes/loft'
import type { Pattern } from './cloth'
import { dress } from './dress'
import type { Beard, Hair } from './hair'
import { drawHead, type Face } from './head'
import type { Hat } from './wear'

// A person as in an illustrated film: slender body, clothes with volume and a head cut in flat planes, on a small
// skeleton. Everybody in the valley comes from here, the rider too. They face +z.
export type Look = {
  height?: number // metres
  build?: number // girth, 1 is average
  shape?: 'broad' | 'curvy'
  child?: boolean
  skin: string
  face?: Face
  hair?: readonly [Hair, string]
  top: readonly [kind: 'shirt' | 'tee' | 'sweater' | 'coat' | 'vest' | 'overalls' | 'swim' | 'bare', color: string, second?: string]
  pattern?: Pattern
  bottom: readonly [kind: 'trousers' | 'shorts' | 'skirt' | 'dress' | 'trunks', color: string]
  length?: number // how high the skirt or the coat ends, in metres
  pleats?: number
  print?: Pattern // of the skirt
  jeans?: boolean
  wideLegs?: boolean
  roll?: string // colour of the turned up trouser legs
  tucked?: boolean
  rolled?: boolean // sleeves
  shoes?: string
  boots?: boolean
  barefoot?: boolean
  hiVis?: boolean
  socks?: string
  tights?: string
  hat?: readonly [Hat, string]
  band?: string // around the hat
  apron?: string
  belt?: string
  hood?: string // of a coat, by the colour of its lining
  trim?: string // cuffs and pockets
  patch?: string // on the sleeve
  quilted?: boolean
  logo?: string
  bag?: string
  glasses?: string
  beard?: readonly [Beard, string]
  scarf?: string
  manner?: Manner
  stoop?: number // how much age bends the back, 0..1
}
// How each one stands when there is nothing to do.
export type Manner = 'easy' | 'hips' | 'behind' | 'thinking'

// Bones by number, with what each one hangs from. Arms and legs: first the one on the person's right.
// The feet come last and stay flat unless somebody turns them.
export const parents = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9, 8, 10] as const
export const joints: readonly (readonly [number, number, number])[] = [
  [0, .95, 0], [0, 1.06, -.005], [0, 1.47, -.004],
  [-.16, 1.375, -.012], [-.21, 1.12, -.014], [.16, 1.375, -.012], [.21, 1.12, -.014],
  [-.088, .9, 0], [-.096, .49, .004], [.088, .9, 0], [.096, .49, .004],
  [-.098, .075, -.008], [.098, .075, -.008],
]

// The corners of a body and the sheet its details are painted on.
export type Figure = { geometry: BufferGeometry, sheet?: HTMLCanvasElement | OffscreenCanvas | ImageBitmap }
// Everybody's head measures much the same, whatever the height of the rest.
const heads = { adult: 1.17, child: 1.02 }
export function model(look: Look): Figure {
  const body = loft(), { child, height = child ? 1.2 : 1.7, skin, face, hair, beard, hat, band, glasses } = look
  const cut = { skin, face: child ? { long: .88, cheeks: 1.25, jaw: .93, chin: .8, nose: .75, brows: .75, ...face } : { ...face }, ...hair ? { hair } : {}, ...beard ? { beard } : {}, ...hat ? { hat } : {}, ...band ? { band } : {}, ...glasses ? { glasses } : {} }
  drawHead(body, cut, [0, child ? 1.462 : 1.49, 0], (child ? heads.child : heads.adult) * 1.74 / height, [1, 2])
  dress(body, look)
  const geometry = body.geometry()
  return { geometry, ...body.canvas ? { sheet: body.canvas } : {} }
}

// A mesh on its own bones, ready to be moved. `root` takes the first bone.
export function assemble({ geometry, sheet }: Figure, root: Object3D) {
  const bones = joints.map(() => new Bone())
  bones.forEach((bone, i) => {
    const [x, y, z] = joints[i]!, parent = parents[i]!, from = joints[parent] ?? [0, 0, 0]
    bone.position.set(x - from[0], y - from[1], z - from[2])
    ;(bones[parent] ?? root).add(bone)
  })
  root.updateMatrixWorld(true)
  const map = sheet && new CanvasTexture(sheet)
  if (map) {
    map.flipY = false
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
  }
  const material = new MeshLambertMaterial({ vertexColors: true, ...map ? { map } : {} }), mesh = new SkinnedMesh(geometry, material)
  mesh.name = 'person'
  mesh.castShadow = mesh.receiveShadow = true
  root.add(mesh)
  mesh.bind(new Skeleton(bones))
  // Wide enough for any gesture, so nobody has to measure it on every frame.
  geometry.boundingSphere = mesh.boundingSphere = new Sphere(new Vector3(0, .95, 0), 1.7)
  geometry.boundingBox = mesh.boundingBox = new Box3(new Vector3(-1.7, -.75, -1.7), new Vector3(1.7, 2.65, 1.7))
  return { bones, mesh, dispose() { geometry.dispose(); material.dispose(); map?.dispose(); mesh.skeleton.dispose() } }
}
