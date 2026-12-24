import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

// Soft bodies made of tubes: rings of flesh or cloth strung along a spine, a neck or a leg.
export type Ring = readonly [x: number, y: number, z: number, wide: number, tall: number, bend?: number]
export type Paint = string | ((x: number, y: number, z: number, up: number) => string)
// What a part hangs from: height and depth of the joint, and what moves it.
export type Joint = readonly [y: number, z: number, role: number, x?: number]
export const still: Joint = [0, 0, 0], tone = new Color()

export function clay() {
  const positions: number[] = [], colors: number[] = [], joints: number[] = [], hinges: number[] = []
  // One facet at a time, each with a single colour: coats have crisp patches.
  function facet(corners: readonly (readonly [number, number, number, number])[], joint: Joint, paint: Paint, up: number, middle?: readonly number[]) {
    const [a, b, c] = corners as [typeof corners[number], typeof corners[number], typeof corners[number]]
    const [x, y, z] = middle ?? [0, 1, 2].map(k => (a[k]! + b[k]! + c[k]!) / 3)
    tone.set(typeof paint === 'string' ? paint : paint(x!, y!, z!, up))
    for (const p of [a, b, c]) {
      positions.push(p[0], p[1], p[2])
      colors.push(tone.r, tone.g, tone.b)
      joints.push(joint[0], joint[1], joint[2], p[3])
      hinges.push(joint[3] ?? 0)
    }
  }
  function tube(rings: readonly Ring[], paint: Paint, joint: Joint = still, sides = 9) {
    const n = rings.length
    const loops = rings.map(([x, y, z, wide, tall, bend = 1], i) => {
      const a = rings[Math.max(0, i - 1)]!, b = rings[Math.min(n - 1, i + 1)]!
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l] as const
      // Sideways as level as the direction allows, and up square to both.
      const base = Math.abs(t[0]) > .9 ? [0, 0, 1] as const : [1, 0, 0] as const, along = base[0] * t[0] + base[2] * t[2]
      let s = [base[0] - t[0] * along, -t[1] * along, base[2] - t[2] * along]
      const m = Math.hypot(...s)
      s = s.map(v => v / m)
      const u = [t[1] * s[2]! - t[2] * s[1]!, t[2] * s[0]! - t[0] * s[2]!, t[0] * s[1]! - t[1] * s[0]!]
      return Array.from({ length: sides }, (_, k) => {
        const a = (k + .5) / sides * Math.PI * 2, c = Math.cos(a) * wide, h = Math.sin(a) * tall
        return [x + s[0]! * c + u[0]! * h, y + s[1]! * c + u[1]! * h, z + s[2]! * c + u[2]! * h, bend] as const
      })
    })
    for (let i = 1; i < n; i++) for (let k = 0; k < sides; k++) {
      const q = (k + 1) % sides, a = loops[i - 1]!, b = loops[i]!, up = Math.sin((k + 1) / sides * Math.PI * 2)
      // Both halves of a patch take the same colour, so bands and blotches have clean edges.
      const middle = [0, 1, 2].map(j => (a[k]![j]! + a[q]![j]! + b[k]![j]! + b[q]![j]!) / 4)
      facet([a[k]!, a[q]!, b[k]!], joint, paint, up, middle)
      facet([a[q]!, b[q]!, b[k]!], joint, paint, up, middle)
    }
    for (const [loop, ring, flip] of [[loops[0]!, rings[0]!, true], [loops[n - 1]!, rings[n - 1]!, false]] as const) {
      const tip = [ring[0], ring[1], ring[2], ring[5] ?? 1] as const
      for (let k = 0; k < sides; k++) { const q = (k + 1) % sides; facet(flip ? [tip, loop[q]!, loop[k]!] : [tip, loop[k]!, loop[q]!], joint, paint, 0) }
    }
  }
  function ball(x: number, y: number, z: number, wide: number, tall: number, long: number, paint: Paint, joint: Joint = still, sides = 7, rings = 5) {
    tube(Array.from({ length: rings }, (_, i): Ring => {
      const a = (i + .5) / rings * Math.PI
      return [x, y, z - Math.cos(a) * long, Math.sin(a) * wide, Math.sin(a) * tall]
    }), paint, joint, sides)
  }
  // Both sides at once.
  const pair = (make: (side: 1 | -1) => void) => { make(-1); make(1) }
  // A leg from the hip to the ground. `knee` bends it back a little, as hind legs are.
  function leg(x: number, hip: number, z: number, thigh: number, shin: number, right: boolean, paint: Paint, hoof: string, back = 0) {
    const joint: Joint = [hip, z, right ? 2 : 1]
    tube([
      [x * .8, hip + thigh * .7, z, thigh * .75, thigh * 1.15, 0], [x, hip * .86, z + back * .3, thigh * .9, thigh * 1.2, 0], [x, hip * .66, z + back * .1, thigh * .62, thigh * .8, 0],
      [x, hip * .5, z - back, shin * 1.15, shin * 1.3, .3], [x, hip * .28, z - back * .6, shin * .85, shin * .95, 1], [x, hip * .12, z - back * .3, shin, shin * 1.1, 1],
    ], paint, joint, 7)
    tube([[x, hip * .13, z - back * .3, shin * 1.1, shin * 1.2, 1], [x, hip * .05, z - back * .1 + shin * .3, shin * 1.35, shin * 1.7, 1], [x, .004, z - back * .1 + shin * .3, shin * 1.4, shin * 1.8, 1]], hoof, joint, 7)
  }
  function geometry() {
    const whole = new BufferGeometry()
    whole.setAttribute('position', new Float32BufferAttribute(positions, 3))
    whole.setAttribute('color', new Float32BufferAttribute(colors, 3))
    whole.setAttribute('joint', new Float32BufferAttribute(joints, 4))
    if (hinges.some(Boolean)) whole.setAttribute('hinge', new Float32BufferAttribute(hinges, 1))
    whole.computeVertexNormals()
    return whole
  }
  return { tube, ball, pair, leg, geometry }
}
