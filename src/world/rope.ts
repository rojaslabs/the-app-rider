import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { yellow } from './bodywork'
import { height } from './relief'

const parts = 14, sides = 5, thick = .026

// A short rope tied to the tail of a vehicle. It drags behind until somebody takes the other end.
export function createRope(length: number) {
  const position = new BufferAttribute(new Float32Array((parts + 1) * sides * 3), 3), geometry = new BufferGeometry()
  geometry.setAttribute('position', position)
  geometry.setIndex(Array.from({ length: parts * sides }, (_, k) => {
    const i = Math.floor(k / sides) * sides, a = k % sides, b = (a + 1) % sides
    return [i + a, i + b, i + sides + a, i + b, i + sides + b, i + sides + a]
  }).flat())
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: yellow, flatShading: true, roughness: .7, emissive: yellow, emissiveIntensity: .12 }))
  mesh.frustumCulled = false
  mesh.castShadow = true
  mesh.name = 'rope'
  const line = Array.from({ length: parts + 1 }, () => new Vector3()), end = new Vector3(), loose = new Vector3(), taken = new Vector3()
  const along = new Vector3(), across = new Vector3(), over = new Vector3()
  let hold = 0, tight = 0, time = 0

  // `back` is the unit direction away from the vehicle. Returns true on the frame the rope tightens.
  function update(dt: number, knot: Vector3, back: { x: number, z: number }, speed: number, hand?: Vector3) {
    time += dt
    if (hand) taken.copy(hand)
    hold = Math.max(0, Math.min(1, hold + dt / .25 * (hand ? 1 : -1)))
    const held = hold * hold * (3 - 2 * hold), lively = Math.min(1, speed / 6)
    const sway = .1 * lively * Math.sin(time * 5.3) + .05 * lively * Math.sin(time * 8.9)
    const x = knot.x + back.x * length * .9 - back.z * sway, z = knot.z + back.z * length * .9 + back.x * sway
    loose.set(x, height({ x, z }) + .04 + .05 * lively * Math.abs(Math.sin(time * 7)), z)
    end.lerpVectors(loose, taken, held)
    // The hand takes it a little before the end, so it runs straight as soon as it pulls.
    const spare = length * (1 - .16 * held), reach = knot.distanceTo(end), slack = Math.sqrt(Math.max(0, spare ** 2 - reach ** 2)) * .55
    for (const [i, p] of line.entries()) {
      const t = i / parts
      p.lerpVectors(knot, end, t)
      // Free, it falls from the knot and drags; in the hand, it sags by what is left over.
      p.y += (1 - held) * (knot.y - end.y) * ((1 - t) ** 2.2 - (1 - t)) - held * slack * 4 * t * (1 - t) * .5
      p.x -= (1 - held) * back.z * sway * Math.sin(t * 7) * .6
      p.z += (1 - held) * back.x * sway * Math.sin(t * 7) * .6
    }
    for (let i = 0; i <= parts; i++) {
      along.subVectors(line[Math.min(parts, i + 1)]!, line[Math.max(0, i - 1)]!).normalize()
      across.set(-along.z, 0, along.x).normalize()
      over.crossVectors(along, across)
      // A knot at the free end.
      const r = thick * (i === parts ? .4 : i === parts - 1 ? 2.1 : 1)
      for (let k = 0; k < sides; k++) {
        const a = k / sides * Math.PI * 2, p = line[i]!, c = Math.cos(a) * r, s = Math.sin(a) * r
        position.setXYZ(i * sides + k, p.x + across.x * c + over.x * s, p.y + over.y * s, p.z + across.z * c + over.z * s)
      }
    }
    position.needsUpdate = true
    const before = tight
    tight = held > .9 ? Math.max(0, Math.min(1, (reach / spare - .9) / .1)) : 0
    return before < .5 && tight >= .5
  }
  return { mesh, update, get tight() { return tight } }
}
export type Rope = ReturnType<typeof createRope>
