import { BufferGeometry, Float32BufferAttribute, MeshLambertMaterial, Color } from 'three'

// Bodies of the animals, made of soft tubes: rings of flesh strung along a spine, a neck or a leg.
// Each animal is a single mesh whose legs and neck bend in the shader.
export type Species = 'sheep' | 'cow' | 'horse' | 'deer' | 'rabbit' | 'hen' | 'duck' | 'frog' | 'dog' | 'cat'

type Ring = readonly [x: number, y: number, z: number, wide: number, tall: number, bend?: number]
type Paint = string | ((x: number, y: number, z: number, up: number) => string)
// What a part hangs from: height and depth of the joint, and what moves it.
type Joint = readonly [y: number, z: number, role: 0 | 1 | 2 | 3 | 4]
const still: Joint = [0, 0, 0], tone = new Color()

function clay() {
  const positions: number[] = [], colors: number[] = [], joints: number[] = []
  // One facet at a time, each with a single colour: coats have crisp patches.
  function facet(corners: readonly (readonly [number, number, number, number])[], joint: Joint, paint: Paint, up: number, middle?: readonly number[]) {
    const [a, b, c] = corners as [typeof corners[number], typeof corners[number], typeof corners[number]]
    const [x, y, z] = middle ?? [0, 1, 2].map(k => (a[k]! + b[k]! + c[k]!) / 3)
    tone.set(typeof paint === 'string' ? paint : paint(x!, y!, z!, up))
    for (const p of [a, b, c]) {
      positions.push(p[0], p[1], p[2])
      colors.push(tone.r, tone.g, tone.b)
      joints.push(joint[0], joint[1], joint[2], p[3])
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
    whole.computeVertexNormals()
    return whole
  }
  return { tube, ball, pair, leg, geometry }
}
// Blotches of a coat, the same on every animal of a kind but never symmetrical.
const blot = (x: number, y: number, z: number, size: number, seed = 0) => {
  const u = x / size + seed, v = y / size, w = z / size + seed * 2
  return Math.sin(u * 2.1 + Math.sin(w * 1.7)) + Math.sin(w * 2.3 + v * 1.3) + Math.sin(v * 2.9 - u * 1.1)
}

// Coats of the cats: orange, black, grey tabby, calico and tortoiseshell. `at` paints a spot of the
// skin; `low` is what shows underneath and on the paws.
export type CatCoat = 'orange' | 'black' | 'tabby' | 'calico' | 'tortoise'
const bands = (y: number, z: number) => Math.sin(z * 62 + (y < .24 ? y * 60 : 0)) > 0
const catCoats: Record<CatCoat, { at: (x: number, y: number, z: number) => string, low: string, muzzle: string, ear: string, eye: string }> = {
  orange: { at: (_x, y, z) => bands(y, z) ? '#bf6420' : '#e28c3a', low: '#f8dfba', muzzle: '#fbead0', ear: '#eab294', eye: '#c98a24' },
  black: { at: () => '#2a2728', low: '#2f2b2c', muzzle: '#363132', ear: '#5a4746', eye: '#d6c23a' },
  tabby: { at: (_x, y, z) => bands(y, z) ? '#4d4946' : '#98938c', low: '#cfc9bf', muzzle: '#e6e1d7', ear: '#c9a097', eye: '#7fae4a' },
  // Large patches on white.
  calico: { at: (x, y, z) => { const v = blot(x, y, z, .115, 2.2); return v > .62 ? '#d97a2c' : v < -.68 ? '#2d292a' : '#faf5ea' }, low: '#fdf9f0', muzzle: '#fdf9f0', ear: '#e8b9ac', eye: '#86ae52' },
  // Black and orange stirred together in small flecks, hardly any white.
  tortoise: { at: (x, y, z) => { const v = blot(x, y, z, .046, .7); return v > .55 ? '#c56a26' : v > .1 ? '#7d4422' : '#2b2423' }, low: '#4a3023', muzzle: '#b8652a', ear: '#8a5a48', eye: '#d29a2c' },
}

const shapes: Record<Species, (coat: CatCoat) => BufferGeometry> = {
  deer() {
    const { tube, ball, pair, leg, geometry } = clay(), coat = '#b0703f', cream = '#f0dcb8', dark = '#3a2a22', neck: Joint = [1.06, .4, 3]
    const hide: Paint = (x, y, z, up) => up < -.55 ? cream : up > .85 ? '#96592f' : coat
    tube([[0, 1.05, -.68, .06, .08], [0, 1.05, -.62, .15, .18], [0, 1.05, -.46, .2, .235], [0, 1.01, -.2, .19, .215], [0, .99, .06, .195, .22], [0, 1.01, .28, .2, .25], [0, 1.06, .44, .165, .22], [0, 1.1, .54, .1, .15]], hide)
    tube([[0, 1.03, .34, .14, .18, 0], [0, 1.2, .5, .115, .15, .35], [0, 1.38, .62, .088, .112, .75], [0, 1.54, .71, .078, .094], [0, 1.64, .75, .07, .08]], (x, y, z, up) => up > .3 ? cream : coat, neck)
    tube([[0, 1.66, .66, .05, .06], [0, 1.68, .73, .098, .108], [0, 1.67, .84, .1, .105], [0, 1.625, .97, .066, .07], [0, 1.59, 1.09, .046, .05], [0, 1.58, 1.14, .03, .034]], (x, y, z, up) => z > 1.09 ? dark : up < -.5 ? cream : coat, neck)
    pair(side => {
      ball(side * .078, 1.7, .89, .02, .026, .026, '#1d1512', neck, 5, 3)
      tube([[side * .07, 1.74, .73, .03, .02], [side * .15, 1.8, .7, .05, .022], [side * .23, 1.85, .67, .035, .015], [side * .28, 1.88, .66, .008, .006]], (x, y, z, up) => up > 0 ? '#e8c4a0' : coat, neck, 6)
      tube([[side * .045, 1.76, .75, .022, .022], [side * .12, 1.94, .66, .019, .019], [side * .22, 2.1, .68, .016, .016], [side * .25, 2.26, .8, .006, .006]], '#e6d5b0', neck, 5)
      tube([[side * .11, 1.92, .67, .014, .014], [side * .1, 2.02, .82, .012, .012], [side * .11, 2.12, .9, .004, .004]], '#e6d5b0', neck, 5)
      tube([[side * .21, 2.08, .68, .013, .013], [side * .33, 2.18, .62, .004, .004]], '#e6d5b0', neck, 5)
      leg(side * .12, .92, .38, .085, .036, side > 0, coat, dark)
      leg(side * .12, .94, -.46, .11, .036, side < 0, coat, dark, .07)
    })
    tube([[0, 1.14, -.62, .05, .05, 0], [0, 1.1, -.7, .055, .06, .5], [0, 1.02, -.76, .025, .03]], (x, y, z, up) => up > 0 ? coat : '#fbf6ea', [1.14, -.62, 4], 6)
    return geometry()
  },
  horse() {
    const { tube, ball, pair, leg, geometry } = clay(), coat = '#ffffff', mane = '#3a2a22', neck: Joint = [1.38, .66, 3]
    tube([[0, 1.32, -.92, .1, .12], [0, 1.33, -.84, .23, .26], [0, 1.31, -.62, .3, .33], [0, 1.24, -.3, .28, .3], [0, 1.22, .04, .285, .32], [0, 1.25, .36, .3, .36], [0, 1.31, .62, .25, .33], [0, 1.36, .78, .15, .22]], coat, still, 10)
    tube([[0, 1.32, .52, .2, .3, 0], [0, 1.52, .74, .165, .25, .3], [0, 1.74, .92, .125, .19, .7], [0, 1.95, 1.06, .1, .145], [0, 2.07, 1.12, .085, .11]], coat, neck, 9)
    tube([[0, 2.11, 1, .06, .08], [0, 2.12, 1.09, .115, .145], [0, 2.07, 1.22, .112, .14], [0, 1.96, 1.38, .085, .1], [0, 1.86, 1.52, .072, .08], [0, 1.82, 1.6, .058, .06]], (x, y, z) => z > 1.52 ? '#8f7f76' : coat, neck, 8)
    tube([[0, 2.24, 1.12, .02, .05], [0, 2.16, .98, .035, .09], [0, 1.96, .84, .035, .1, .9], [0, 1.74, .66, .035, .09, .6], [0, 1.56, .48, .02, .05, .2]], mane, neck, 5)
    pair(side => {
      ball(side * .1, 2.1, 1.24, .02, .03, .03, '#1d1512', neck, 5, 3)
      tube([[side * .06, 2.22, 1.07, .035, .025], [side * .075, 2.31, 1.08, .03, .02], [side * .08, 2.39, 1.1, .006, .006]], coat, neck, 6)
      leg(side * .17, 1.14, .5, .125, .056, side > 0, (x, y) => y < .34 ? '#6d5a50' : coat, mane)
      leg(side * .18, 1.16, -.66, .16, .058, side < 0, (x, y) => y < .34 ? '#6d5a50' : coat, mane, .09)
    })
    tube([[0, 1.46, -.86, .05, .05, 0], [0, 1.4, -1, .08, .09, .4], [0, 1.12, -1.1, .095, .11, .8], [0, .82, -1.12, .07, .08], [0, .6, -1.1, .015, .02]], mane, [1.46, -.86, 4], 7)
    return geometry()
  },
  cow() {
    const { tube, ball, pair, leg, geometry } = clay(), cream = '#f6f1e6', ink = '#33292a', pink = '#e8a79c', neck: Joint = [1.16, .74, 3]
    const hide: Paint = (x, y, z, up) => up < -.8 ? cream : blot(x, y, z, .46, 1.3) > .75 ? ink : cream
    tube([[0, 1.1, -.98, .14, .16], [0, 1.09, -.9, .29, .3], [0, 1.06, -.66, .38, .39], [0, 1, -.3, .41, .42], [0, .98, .08, .415, .43], [0, 1.02, .42, .37, .41], [0, 1.08, .7, .28, .35], [0, 1.12, .88, .17, .24]], hide, still, 11)
    tube([[0, 1.12, .66, .22, .3, 0], [0, 1.2, .9, .185, .25, .5], [0, 1.27, 1.08, .16, .19], [0, 1.29, 1.16, .13, .15]], (x, y, z) => blot(x, y, z, .46, 1.3) > .4 ? ink : cream, neck)
    tube([[0, 1.36, 1.04, .1, .1], [0, 1.36, 1.12, .175, .165], [0, 1.31, 1.26, .165, .165], [0, 1.22, 1.42, .12, .125], [0, 1.15, 1.54, .125, .11], [0, 1.12, 1.62, .1, .085]], (x, y, z, up) => z > 1.47 ? pink : Math.abs(x) < .06 && up > 0 ? cream : ink, neck)
    pair(side => {
      ball(side * .15, 1.38, 1.24, .022, .032, .032, '#120d0c', neck, 5, 3)
      tube([[side * .14, 1.42, 1.1, .04, .03], [side * .25, 1.42, 1.08, .075, .035], [side * .35, 1.37, 1.06, .055, .025], [side * .41, 1.33, 1.06, .012, .01]], (x, y, z, up) => up < 0 ? pink : ink, neck, 6)
      tube([[side * .09, 1.48, 1.1, .035, .035], [side * .17, 1.56, 1.1, .028, .028], [side * .2, 1.66, 1.14, .006, .006]], '#e2d8bd', neck, 6)
      leg(side * .23, .84, .56, .13, .066, side > 0, (x, y, z) => blot(x, y, z, .4, 2.1) > 1 ? ink : cream, ink)
      leg(side * .24, .88, -.7, .16, .068, side < 0, (x, y, z) => blot(x, y, z, .4, .4) > .9 ? ink : cream, ink, .07)
    })
    ball(0, .68, -.5, .17, .13, .2, pink, still, 8, 5)
    tube([[0, 1.36, -.93, .035, .035, 0], [0, 1.2, -1.03, .028, .028, .4], [0, .86, -1.07, .022, .022, .9]], cream, [1.36, -.93, 4], 6)
    ball(0, .76, -1.07, .055, .11, .055, ink, [1.36, -.93, 4], 6, 4)
    return geometry()
  },
  sheep() {
    const { tube, ball, pair, leg, geometry } = clay(), wool = ['#f4ecdc', '#ebe1cd', '#fbf6ea'], face = '#3f3532', neck: Joint = [.78, .4, 3]
    const fleece: Paint = (x, y, z) => wool[Math.floor(Math.abs(Math.sin(x * 31 + y * 17 + z * 23)) * 2.99)]!
    // Wool in clumps: the rings swell and shrink.
    tube([[0, .68, -.6, .12, .12], [0, .69, -.54, .27, .26], [0, .7, -.44, .33, .32], [0, .69, -.32, .315, .3], [0, .7, -.18, .36, .345], [0, .69, -.04, .335, .315], [0, .7, .1, .365, .345], [0, .7, .24, .325, .31], [0, .71, .36, .3, .29], [0, .72, .46, .2, .2]], fleece, still, 11)
    for (let i = 0; i < 9; i++) ball(.17 * Math.sin(i * 2.4), .93 + .05 * Math.cos(i * 1.7), -.42 + i * .1, .13, .1, .12, fleece, still, 7, 4)
    tube([[0, .8, .34, .16, .17, 0], [0, .87, .5, .12, .13, .7], [0, .9, .57, .1, .1]], fleece, neck, 8)
    tube([[0, .95, .48, .06, .06], [0, .95, .55, .1, .105], [0, .92, .66, .094, .098], [0, .86, .78, .062, .066], [0, .83, .84, .036, .036]], face, neck, 8)
    ball(0, 1.02, .52, .115, .075, .1, fleece, neck, 7, 4)
    pair(side => {
      ball(side * .086, .95, .66, .015, .02, .02, '#e9d9a8', neck, 5, 3)
      tube([[side * .08, .97, .55, .03, .02], [side * .16, .95, .54, .045, .02], [side * .235, .9, .54, .01, .008]], face, neck, 6)
      leg(side * .15, .5, .28, .07, .034, side > 0, (x, y) => y > .36 ? '#ebe1cd' : face, '#1f1a18')
      leg(side * .15, .5, -.36, .085, .034, side < 0, (x, y) => y > .36 ? '#ebe1cd' : face, '#1f1a18', .03)
    })
    ball(0, .72, -.62, .06, .1, .06, fleece, [.78, -.58, 4], 6, 4)
    return geometry()
  },
  dog() {
    const { tube, ball, pair, leg, geometry } = clay(), coat = '#ffffff', pale = '#fdf3e2', neck: Joint = [.6, .3, 3]
    const hide: Paint = (x, y, z, up) => up < -.45 ? pale : coat
    tube([[0, .56, -.42, .05, .06], [0, .55, -.37, .11, .125], [0, .53, -.24, .125, .135], [0, .52, -.06, .115, .12], [0, .5, .12, .14, .165], [0, .51, .28, .135, .17], [0, .55, .38, .09, .12]], hide)
    tube([[0, .54, .24, .11, .14, 0], [0, .64, .37, .09, .11, .5], [0, .74, .45, .082, .09]], (x, y, z, up) => up > .2 ? pale : coat, neck, 8)
    tube([[0, .655, .355, .1, .118, .6], [0, .69, .405, .097, .11, .8]], '#c9493b', neck, 8)
    tube([[0, .8, .37, .05, .05], [0, .81, .43, .105, .105], [0, .8, .53, .1, .1], [0, .755, .62, .058, .06], [0, .735, .72, .046, .048], [0, .73, .765, .03, .03]], (x, y, z, up) => z > .6 || up < -.4 ? pale : coat, neck)
    ball(0, .752, .775, .024, .02, .018, '#1d1716', neck, 6, 3)
    pair(side => {
      ball(side * .062, .83, .6, .014, .017, .014, '#1d1716', neck, 5, 3)
      tube([[side * .07, .88, .45, .03, .022], [side * .13, .86, .46, .045, .024], [side * .15, .76, .47, .045, .022], [side * .145, .69, .48, .012, .01]], '#7a5238', neck, 6)
      leg(side * .085, .44, .24, .058, .027, side > 0, hide, pale)
      leg(side * .085, .46, -.3, .075, .027, side < 0, hide, pale, .045)
    })
    tube([[0, .58, -.38, .03, .03, 0], [0, .68, -.5, .034, .034, .4], [0, .82, -.56, .032, .032, .8], [0, .94, -.52, .008, .008]], (x, y) => y > .84 ? pale : coat, [.58, -.38, 4], 6)
    return geometry()
  },
  cat(kind) {
    const { tube, ball, pair, leg, geometry } = clay(), { at, low, muzzle, ear, eye } = catCoats[kind], neck: Joint = [.33, .16, 3]
    tube([[0, .3, -.25, .03, .035], [0, .3, -.22, .066, .075], [0, .293, -.175, .073, .083], [0, .285, -.13, .075, .086], [0, .278, -.075, .072, .081], [0, .272, -.02, .068, .076],
      [0, .272, .03, .07, .08], [0, .272, .08, .072, .086], [0, .278, .118, .067, .081], [0, .285, .155, .06, .075], [0, .3, .2, .035, .045]], (x, y, z, up) => up < -.6 ? low : at(x, y, z), still, 11)
    tube([[0, .295, .13, .056, .062, 0], [0, .335, .19, .05, .054, .5], [0, .37, .215, .048, .05]], (x, y, z, up) => up > .3 ? low : at(x, y, z), neck, 9)
    tube([[0, .395, .165, .03, .03], [0, .4, .19, .064, .058], [0, .4, .22, .068, .06], [0, .396, .25, .061, .053], [0, .385, .275, .042, .038], [0, .378, .295, .022, .02]],
      (x, y, z, up) => z > .262 && up < .4 ? muzzle : at(x, y, z), neck, 10)
    ball(0, .39, .298, .009, .007, .007, kind === 'black' ? '#1a1718' : '#d98a86', neck, 5, 3)
    pair(side => {
      ball(side * .03, .408, .272, .012, .014, .009, eye, neck, 6, 3)
      ball(side * .031, .408, .28, .004, .011, .005, '#120f0d', neck, 4, 3)
      tube([[side * .038, .43, .205, .026, .014], [side * .046, .465, .2, .015, .009], [side * .05, .494, .198, .002, .002]], (x, y, z, up) => up > .2 ? ear : at(x, y, z), neck, 5)
      for (const lift of [-.004, .006]) tube([[side * .018, .378, .288, .0016, .0016], [side * .085, .378 + lift * 2.4, .282, .0008, .0008]], '#f6f1e6', neck, 3)
      leg(side * .042, .23, .12, .028, .0155, side > 0, (x, y, z) => y < .07 ? low : at(x, y, z), low)
      leg(side * .044, .25, -.165, .042, .016, side < 0, (x, y, z) => y < .06 ? low : at(x, y, z), low, .03)
    })
    tube([[0, .32, -.235, .02, .02, 0], [0, .345, -.275, .02, .02, .15], [0, .385, -.31, .02, .02, .35], [0, .43, -.33, .02, .02, .55], [0, .48, -.336, .02, .02, .72], [0, .53, -.33, .019, .019, .86],
      [0, .575, -.312, .018, .018], [0, .615, -.285, .016, .016], [0, .645, -.25, .012, .012], [0, .655, -.232, .003, .003]], (x, y) => at(x, .3, y * .8), [.32, -.235, 4], 6)
    return geometry()
  },
  rabbit() {
    const { tube, ball, pair, geometry } = clay(), coat = '#ffffff', pale = '#fbf5ea', head: Joint = [.2, .1, 3]
    tube([[0, .13, -.2, .04, .05], [0, .15, -.17, .09, .1], [0, .16, -.08, .108, .125], [0, .145, .03, .088, .1], [0, .15, .11, .06, .075]], (x, y, z, up) => up < -.5 ? pale : coat)
    tube([[0, .2, .07, .04, .045], [0, .235, .11, .064, .064], [0, .235, .18, .058, .057], [0, .215, .235, .034, .034], [0, .21, .255, .016, .016]], (x, y, z, up) => up < -.4 || z > .24 ? pale : coat, head, 8)
    pair(side => {
      ball(side * .05, .248, .185, .009, .012, .012, '#1d1512', head, 5, 3)
      tube([[side * .025, .275, .12, .016, .012], [side * .038, .35, .1, .024, .012], [side * .046, .43, .085, .021, .01], [side * .048, .485, .08, .005, .004]], (x, y, z, up) => up > .2 ? '#e8b9ac' : coat, head, 6)
      ball(side * .075, .1, -.1, .04, .075, .085, coat, [.14, -.1, side > 0 ? 1 : 2], 7, 4)
      tube([[side * .07, .03, -.13, .018, .018], [side * .072, .022, -.05, .022, .018], [side * .072, .018, .02, .014, .012]], pale, [.12, -.1, side > 0 ? 1 : 2], 6)
      tube([[side * .042, .12, .09, .022, .024], [side * .044, .05, .1, .016, .017], [side * .044, .008, .115, .018, .022]], coat, [.13, .09, side > 0 ? 2 : 1], 6)
    })
    ball(0, .165, -.215, .036, .036, .034, '#fffdf8', still, 6, 4)
    return geometry()
  },
  hen() {
    const { tube, ball, pair, geometry } = clay(), coat = '#ffffff', red = '#d8432f', yellow = '#e8a23c', head: Joint = [.34, .1, 3]
    tube([[0, .4, -.24, .03, .06], [0, .37, -.19, .07, .1], [0, .3, -.1, .115, .13], [0, .27, 0, .125, .135], [0, .29, .09, .1, .115], [0, .34, .15, .06, .07]], coat, still, 9)
    for (let i = -2; i <= 2; i++) tube([[i * .016, .4, -.18, .02, .03], [i * .034, .5, -.25, .026, .045], [i * .046, .57 - Math.abs(i) * .02, -.27, .008, .012]], i % 2 ? '#d9cbb4' : '#8a7460', still, 5)
    tube([[0, .32, .08, .07, .08, 0], [0, .42, .14, .046, .05, .6], [0, .5, .165, .04, .042], [0, .56, .175, .036, .036], [0, .59, .175, .015, .015]], coat, head, 8)
    tube([[0, .535, .2, .016, .016], [0, .525, .235, .012, .01], [0, .515, .262, .003, .003]], yellow, head, 5)
    for (let i = 0; i < 3; i++) ball(0, .605 - i * .004, .2 - i * .032, .011, .026 - i * .003, .018, red, head, 5, 3)
    ball(0, .49, .215, .012, .024, .012, red, head, 5, 3)
    pair(side => {
      ball(side * .033, .55, .19, .007, .009, .009, '#1d1512', head, 5, 3)
      tube([[side * .1, .33, .06, .02, .05], [side * .128, .3, -.03, .02, .075], [side * .115, .31, -.12, .014, .05], [side * .08, .34, -.18, .004, .012]], '#e6dac4', still, 6)
      const joint: Joint = [.18, 0, side > 0 ? 1 : 2]
      tube([[side * .05, .2, 0, .034, .034, 0], [side * .05, .13, 0, .012, .012, .5], [side * .05, .015, .005, .01, .01]], yellow, joint, 5)
      for (const a of [-.5, 0, .5]) tube([[side * .05, .012, 0, .008, .008], [side * .05 + .05 * Math.sin(a), .008, .055, .004, .004]], yellow, joint, 4)
    })
    return geometry()
  },
  duck() {
    const { tube, ball, pair, geometry } = clay(), coat = '#ffffff', green = '#23694f', bill = '#e8a23c', head: Joint = [.14, .14, 3]
    tube([[0, .2, -.34, .02, .02], [0, .15, -.27, .06, .05], [0, .09, -.17, .12, .1], [0, .06, -.02, .148, .125], [0, .07, .13, .12, .11], [0, .1, .22, .06, .065]], (x, y, z) => z < -.24 ? '#3a3f42' : z > .1 ? '#8a5a3c' : coat, still, 10)
    tube([[0, .1, .13, .07, .075, 0], [0, .2, .19, .046, .05, .5], [0, .27, .2, .042, .044, .8], [0, .33, .2, .046, .046]], (x, y) => y < .22 ? '#fdf8ee' : green, head, 8)
    tube([[0, .36, .14, .03, .03], [0, .37, .18, .064, .062], [0, .37, .24, .06, .058], [0, .35, .29, .034, .034]], green, head, 8)
    tube([[0, .35, .28, .028, .02], [0, .335, .34, .034, .012], [0, .33, .385, .024, .007]], bill, head, 6)
    pair(side => {
      ball(side * .053, .39, .245, .008, .01, .01, '#120d0c', head, 5, 3)
      tube([[side * .11, .13, .1, .02, .04], [side * .145, .12, 0, .022, .062], [side * .125, .14, -.13, .016, .045], [side * .07, .18, -.24, .004, .01]], (x, y, z) => z < -.02 && z > -.1 ? '#3f6fb0' : '#b8a88e', still, 6)
    })
    return geometry()
  },
  frog() {
    const { tube, ball, pair, geometry } = clay(), green = '#6da84f', belly = '#dfe8b0'
    tube([[0, .04, -.1, .02, .015], [0, .055, -.08, .05, .035], [0, .07, -.02, .072, .052], [0, .078, .04, .072, .048], [0, .07, .09, .052, .034], [0, .065, .115, .024, .014]], (x, y, z, up) => up < -.3 ? belly : Math.sin(x * 60 + z * 47) > .75 ? '#4f8a3c' : green, still, 8)
    pair(side => {
      ball(side * .04, .125, .05, .02, .022, .02, green, still, 6, 4)
      ball(side * .047, .13, .064, .012, .014, .01, '#1d1f14', still, 5, 3)
      const joint: Joint = [.05, -.05, 1]
      tube([[side * .055, .05, -.06, .024, .028, 0], [side * .1, .06, .0, .022, .024, .5], [side * .095, .03, -.07, .014, .014], [side * .11, .01, .0, .02, .008], [side * .115, .006, .04, .006, .004]], green, joint, 6)
      tube([[side * .055, .05, .07, .014, .015], [side * .075, .02, .09, .01, .01], [side * .08, .006, .115, .016, .006]], green, still, 5)
    })
    return geometry()
  },
}
const built = new Map<string, BufferGeometry>()
export function speciesGeometry(species: Species, coat: CatCoat = 'orange') {
  const key = species === 'cat' ? coat : species
  if (!built.has(key)) built.set(key, shapes[species](coat))
  return built.get(key)!.clone()
}

// `stance` of each animal: phase of its step, how far the legs swing, how low the head hangs.
export function animalMaterial() {
  const material = new MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = shader => {
    shader.vertexShader = `attribute vec4 joint;
      attribute vec3 stance;
      vec2 swung(vec2 p, vec2 about, float a) { p -= about; return about + vec2(cos(a) * p.x - sin(a) * p.y, sin(a) * p.x + cos(a) * p.y); }
    ` + shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      // Legs swing from the hip and fold at the knee on their way forward; necks bend along their length.
      float phase = stance.x + (joint.z > 1.5 ? 3.1416 : 0.), swing = 0., fold = 0.;
      if (joint.z > .5 && joint.z < 2.5) { swing = sin(phase) * stance.y; fold = max(0., -cos(phase)) * stance.y * 1.5 * joint.w; }
      else if (joint.z > 2.5 && joint.z < 3.5) swing = stance.z * joint.w;
      else if (joint.z > 3.5) swing = (.22 * sin(stance.x * 1.7) + .5 * stance.y) * joint.w;
      objectNormal.yz = swung(objectNormal.yz, vec2(0.), swing + fold);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.yz = swung(swung(transformed.yz, vec2(joint.x * .5, joint.y), fold), joint.xy, swing);`)
  }
  return material
}
