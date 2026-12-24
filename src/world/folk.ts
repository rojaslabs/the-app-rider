import { Bone, Float32BufferAttribute, Group, MeshLambertMaterial, SkinnedMesh, Skeleton, Sphere, Uint16BufferAttribute, Vector3 } from 'three'
import { clay, type Joint, type Paint, type Ring } from '../core/shapes/clay'

// People of the valley: soft low poly bodies on a small skeleton, all moved by the same few animations.
// They face +z. Every figure is a single mesh, so one more neighbour costs one more draw call.
export type Hair = 'short' | 'bun' | 'long' | 'bob' | 'curly' | 'ponytail' | 'braid' | 'ring' | 'crop' | 'none'
export type Hat = 'beret' | 'straw' | 'beanie' | 'cap' | 'kerchief' | 'bowler' | 'baker'
export type Look = {
  height?: number // metres
  build?: number // girth, 1 is average
  child?: boolean
  skin: string
  hair?: readonly [Hair, string]
  top: readonly [kind: 'shirt' | 'tee' | 'sweater' | 'coat' | 'vest' | 'overalls', color: string, second?: string]
  pattern?: 'stripes' | 'checks' | 'buttons'
  bottom: readonly [kind: 'trousers' | 'shorts' | 'skirt' | 'dress', color: string]
  shoes?: string
  hat?: readonly [Hat, string]
  apron?: string
  glasses?: string
  beard?: readonly ['full' | 'moustache' | 'goatee', string]
  scarf?: string
}

// Bones by number, with what each one hangs from. Arms and legs: first the one on the person's right.
const parents = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9] as const
const joints: readonly (readonly [number, number, number])[] = [
  [0, .92, 0], [0, 1.06, -.005], [0, 1.46, -.005],
  [-.19, 1.385, -.01], [-.215, 1.12, -.015], [.19, 1.385, -.01], [.215, 1.12, -.015],
  [-.095, .9, 0], [-.1, .49, .005], [.095, .9, 0], [.1, .49, .005],
]
const role = (bone: number): Joint => [0, 0, bone]
const chest = role(1), skull = role(2)

const shade = (color: string, by: number) => {
  const n = parseInt(color.slice(1), 16), part = (shift: number) => Math.max(0, Math.min(255, Math.round((n >> shift & 255) * by)))
  return `#${(part(16) << 16 | part(8) << 8 | part(0)).toString(16).padStart(6, '0')}`
}

function geometry(look: Look) {
  const { tube, ball, pair, geometry } = clay(), { build = 1, skin, top: [kind, cloth, second = '#f3ead6'], bottom: [lower, fabric], shoes = '#4a3429', pattern, apron } = look
  const g = (build - 1) * .6 + 1, bulge = Math.max(0, build - 1) * .22 // where the extra weight goes
  const long = kind === 'coat', bare = kind === 'tee', skirt = lower === 'skirt' || lower === 'dress'
  const upper = lower === 'dress' && !long ? fabric : cloth

  // Clothes are painted on: stripes, checks, buttons, braces and aprons. The front is 0 and the sides ±π/2.
  const wear: Paint = (x, y, z) => {
    const round = Math.abs(Math.atan2(x, z)), brace = Math.abs(Math.sin(round)) > .3 && Math.abs(Math.sin(round)) < .7
    if (apron && y < 1.3 && round < (y < 1.03 ? 1.3 : .8)) return apron
    if (kind === 'overalls' && (y < 1.13 || (y < 1.27 && round < .8) || (y > 1.13 && brace))) return second
    if (kind === 'vest' && round < .3) return second
    if (long && round < .3 && y > 1.24) return second
    if (pattern === 'stripes') return Math.round(y / .047) % 2 ? upper : second
    if (pattern === 'checks') return (Math.round(y / .06) + Math.round(Math.atan2(x, z) / .52)) % 2 ? upper : shade(upper, .78)
    if (pattern === 'buttons' && round < .3) return second
    return upper
  }
  const waist = kind === 'overalls' ? second : lower === 'trousers' || lower === 'shorts' ? fabric : upper
  tube([
    [0, .8, .005, .1 * g, .085 * g, 0], [0, .86, .003, .155 * g, .115 * g + bulge * .4, 0], [0, .94, .004 + bulge * .2, .16 * g, .118 * g + bulge * .8, 0],
  ], apron ? (x, _, z) => Math.abs(Math.atan2(x, z)) < 1.3 ? apron : waist : waist, chest, 12)
  // Up from the belt: belly, ribs, shoulders and collar.
  const rows: Ring[] = []
  for (const [y, z, wide, deep, bend] of [
    [.925, .004, .163, .12, 0], [.98, .006, .158, .118, .2], [1.04, .006, .152, .113, .5], [1.1, .004, .156, .113, .8], [1.17, .002, .166, .116, 1],
    [1.24, 0, .174, .118, 1], [1.31, -.004, .178, .112, 1], [1.37, -.008, .165, .096, 1], [1.415, -.01, .115, .078, 1], [1.445, -.008, .062, .06, 1],
  ] as const) rows.push([0, y, z + bulge * (y < 1.2 ? .5 : .15), wide * g + bulge * (y < 1.2 ? .35 : 0), deep * g + bulge * (y < 1.2 ? .9 : .2), bend])
  tube(rows, wear, chest, 12)
  tube([[0, 1.4, -.012, .056, .056], [0, 1.46, -.002, .05, .052], [0, 1.52, .006, .05, .052]], skin, skull, 8)
  if (long) tube([[0, 1.0, .004, .17 * g, .128 * g + bulge, .2], [0, .9, .004, .178 * g, .135 * g + bulge, 0], [0, .76, .004, .19 * g, .145 * g + bulge, 0], [0, .62, .004, .198 * g, .152 * g, 0], [0, .615, .004, .16 * g, .12 * g, 0]],
    (x, y, z) => z > .06 && Math.abs(x) < .03 ? shade(cloth, .7) : cloth, chest, 12)
  if (skirt) {
    const hem = lower === 'dress' ? .42 : .5
    tube([[0, 1.0, .004, .15 * g, .115 * g + bulge, .3], [0, .9, .004, .175 * g, .14 * g + bulge, 0], [0, .72, .006, .21 * g, .185 * g, 0], [0, hem, .008, .245 * g, .225 * g, 0], [0, hem + .01, .008, .2 * g, .18 * g, 0]],
      (x, y, z) => apron && z > .05 && Math.abs(x) < .15 && y > hem + .06 ? apron : pattern === 'stripes' && lower === 'skirt' ? Math.round(y / .06) % 2 ? fabric : shade(fabric, .8) : fabric, chest, 12)
  } else if (apron) tube([[0, 1, .012, .15 * g, .125 * g + bulge, 0], [0, .88, .02, .16 * g, .128 * g + bulge, 0], [0, .62, .02, .165 * g, .125 * g, 0], [0, .61, .02, .15 * g, .11 * g, 0]], (x, y, z) => z > .02 ? apron : fabric, chest, 12)

  pair(side => {
    const arm = side < 0 ? 4 : 6, leg = side < 0 ? 8 : 10, wide = 1 + (build - 1) * .5
    ball(side * .178, 1.343, -.01, .054 * wide, .05 * wide, .056 * wide, (x, y, z) => pattern === 'stripes' || pattern === 'checks' ? wear(x, y, z, 0) : kind === 'vest' ? second : kind === 'overalls' ? cloth : upper, role(arm - 1), 8, 5)
    // Sleeve, elbow and forearm in one piece: it bends where the weights cross.
    const sleeve = bare ? 1.2 : kind === 'vest' ? 1 : .9, cover = kind === 'vest' ? second : kind === 'overalls' ? cloth : upper
    tube([
      [side * .19, 1.36, -.01, .044 * wide, .046 * wide, 0], [side * .198, 1.32, -.011, .051 * wide, .055 * wide, 0], [side * .208, 1.25, -.012, .05 * wide, .053 * wide, 0], [side * .214, 1.17, -.014, .046 * wide, .048 * wide, .15],
      [side * .217, 1.12, -.014, .044 * wide, .046 * wide, .5], [side * .22, 1.07, -.012, .042 * wide, .044 * wide, .85], [side * .226, .97, -.004, .037 * wide, .039 * wide, 1], [side * .23, .88, .004, .031, .034, 1],
    ], (x, y) => y < sleeve ? skin : pattern === 'stripes' || pattern === 'checks' ? wear(x, y, -.1, 0) : cover, role(arm), 8)
    ball(side * .232, .81, .012, .027, .058, .04, skin, role(arm), 7, 4)
    ball(side * .22, .83, .05, .014, .034, .016, skin, role(arm), 5, 3)
    const trousers = lower === 'trousers' || kind === 'overalls', cut = lower === 'shorts' ? .56 : trousers ? .1 : 2
    const thick = trousers ? 1 : .92, cloth2 = kind === 'overalls' ? second : fabric
    tube([
      [side * .07, .9, 0, .075 * wide, .088 * wide, 0], [side * .088, .8, .002, .082 * wide * thick, .092 * wide * thick, 0], [side * .094, .66, .004, .072 * wide * thick, .078 * wide * thick, 0],
      [side * .098, .54, .005, .06 * thick, .064 * thick, .2], [side * .1, .49, .006, .057 * thick, .06 * thick, .5], [side * .1, .43, .002, .055 * thick, .058 * thick, .85],
      [side * .1, .28, -.006, .052 * thick, .056 * thick, 1], [side * .1, .11, 0, .047 * thick, .052 * thick, 1], [side * .1, .085, 0, .035, .04, 1],
    ], (x, y) => y > cut ? cloth2 : y > .22 || lower === 'shorts' ? skin : shade(skin, .97), role(leg), 8)
    tube([[side * .1, .052, -.075, .028, .034], [side * .1, .058, -.045, .043, .054], [side * .1, .057, .01, .046, .053], [side * .103, .042, .07, .051, .038], [side * .105, .034, .125, .045, .03], [side * .105, .03, .152, .024, .02]], shoes, role(leg), 8)
  })

  // Heads are a little larger than life, to be read from the saddle.
  const k = look.child ? 1.32 : 1.13, y0 = 1.485, up = (y: number) => y0 + (y - y0) * k
  const face = (rings: readonly (readonly [number, number, number, number])[], paint: Paint, sides = 12) => tube(rings.map(([y, z, wide, deep]): Ring => [0, up(y), z * k, wide * k, deep * k]), paint, skull, sides)
  const spot = (x: number, y: number, z: number, wide: number, tall: number, deep: number, paint: Paint, sides = 6, rings = 4) => ball(x * k, up(y), z * k, wide * k, tall * k, deep * k, paint, skull, sides, rings)
  const elder = look.hair?.[0] === 'ring'
  face([[1.487, .032, .03, .028], [1.5, .028, .05, .052], [1.53, .018, .066, .075], [1.57, .01, .077, .09], [1.62, .004, .082, .098], [1.665, -.002, .082, .1], [1.705, -.008, .07, .088], [1.733, -.012, .042, .056]], skin)
  pair(side => {
    spot(side * .031, 1.612, .094, .0105, .0135, .01, '#241a16', 6, 3)
    spot(side * .032, 1.638, .097, .017, .0045, .006, look.hair && !elder ? shade(look.hair[1], .8) : '#8f8a84', 5, 3)
    spot(side * .083, 1.6, -.002, .012, .024, .017, shade(skin, .93), 6, 3)
  })
  spot(0, 1.588, .106, .0125, .02, .019, shade(skin, .94), 6, 4)
  tube([[-.027, 1.556, .083], [-.012, 1.549, .092], [.012, 1.549, .092], [.027, 1.556, .083]].map(([x, y, z], i): Ring => [x! * k, up(y!), z! * k, i % 3 ? .0055 * k : .002, .006]), '#9c4b43', skull, 5)

  const [style, tint] = look.hair ?? ['none', '#000000']
  if (style !== 'none' && style !== 'ring') {
    const lift = style === 'crop' ? .4 : 1
    // Cap of hair: it leaves the face free because it sits further back.
    face([[1.575, -.052, .072, .058], [1.61, -.036, .083 + .006 * lift, .078], [1.655, -.017, .086 + .006 * lift, .097], [1.69, -.008, .08 + .008 * lift, .1], [1.722, -.01, .062 + .01 * lift, .08 + .006 * lift], [1.746 + .006 * lift, -.013, .036, .048], [1.753 + .009 * lift, -.014, .008, .01]], tint)
    if (style === 'short' || style === 'crop') pair(side => spot(side * .08, 1.63, .012, .01, .026, .03, tint, 5, 3))
  }
  if (style === 'ring') pair(side => { spot(side * .074, 1.61, -.04, .022, .032, .05, tint, 6, 4); spot(side * .035, 1.595, -.088, .042, .034, .022, tint, 6, 4) })
  if (style === 'bun') spot(0, 1.755, -.062, .04, .036, .04, tint, 8, 5)
  if (style === 'ponytail') tube([[0, up(1.69), -.1 * k, .024, .024], [0, up(1.68), -.145 * k, .034, .03], [0, up(1.6), -.17 * k, .036, .03], [0, up(1.48), -.155 * k, .024, .02], [0, up(1.42), -.14 * k, .006, .006]], tint, skull, 7)
  if (style === 'braid') for (let i = 0; i < 6; i++) spot(.02 * Math.sin(i * 3.1), 1.6 - i * .042, -.105 - .004 * i, .028 - .002 * i, .028, .024, i % 2 ? tint : shade(tint, .86), 6, 3)
  if (style === 'long') face([[1.655, -.04, .094, .072], [1.6, -.05, .099, .066], [1.52, -.056, .104, .06], [1.43, -.066, .104, .046], [1.37, -.074, .088, .03], [1.36, -.074, .03, .01]], tint)
  if (style === 'bob') { face([[1.65, -.03, .1, .078], [1.58, -.036, .108, .076], [1.535, -.034, .106, .074], [1.525, -.034, .07, .05]], tint); pair(side => spot(side * .088, 1.585, .03, .014, .052, .026, tint, 6, 4)) }
  if (style === 'curly') for (let i = 0; i < 22; i++) {
    const a = i * 2.4, h = 1.63 + .125 * (i / 21), r = .092 * Math.sqrt(Math.max(.05, 1 - ((h - 1.63) / .14) ** 2))
    const x = r * Math.sin(a), z = r * Math.cos(a) - .014
    if (z > .05 && h < 1.7) continue
    spot(x, h, z, .034, .032, .034, i % 3 ? tint : shade(tint, 1.12), 6, 4)
  }

  if (look.beard) {
    const [cut, gray] = look.beard
    if (cut === 'full') face([[1.468, .03, .03, .03], [1.485, .03, .058, .062], [1.52, .022, .074, .082], [1.553, .013, .08, .0865], [1.556, .013, .06, .06]], gray)
    if (cut === 'goatee') spot(0, 1.505, .078, .026, .03, .018, gray, 6, 4)
    if (cut !== 'goatee') pair(side => tube([[side * .002, up(1.566), .101 * k, .008, .009], [side * .02 * k, up(1.562), .1 * k, .009, .009], [side * .042 * k, up(1.552), .088 * k, .003, .003]], gray, skull, 5))
  }
  if (look.glasses) {
    const frame = look.glasses
    pair(side => {
      tube(Array.from({ length: 9 }, (_, i): Ring => { const a = i / 8 * Math.PI * 2; return [(side * .033 + .021 * Math.cos(a)) * k, up(1.611 + .019 * Math.sin(a)), .108 * k, .0028, .0028] }), frame, skull, 4)
      tube([[side * .054 * k, up(1.614), .105 * k, .0028, .0028], [side * .085 * k, up(1.612), .02 * k, .0028, .0028]], frame, skull, 4)
    })
    tube([[-.012 * k, up(1.612), .11 * k, .0028, .0028], [.012 * k, up(1.612), .11 * k, .0028, .0028]], frame, skull, 4)
  }
  if (look.scarf) {
    const wool = look.scarf
    tube([[0, 1.405, .0, .088, .09], [0, 1.43, .006, .1, .1], [0, 1.465, .008, .092, .094], [0, 1.485, .01, .06, .06]], (_x, y) => y > 1.45 ? shade(wool, .9) : wool, role(1), 10)
    tube([[.045, 1.43, .1, .035, .016], [.055, 1.33, .13, .036, .012], [.058, 1.22, .13, .036, .01]], (_x, y) => y < 1.25 ? '#f3ead6' : wool, role(1), 6)
  }
  if (look.hat) {
    const [shape, felt] = look.hat, band = shade(felt, .62)
    if (shape === 'straw') { face([[1.685, -.01, .1, .115], [1.689, -.01, .19, .205], [1.696, -.01, .192, .207], [1.7, -.01, .096, .112]], felt, 14); face([[1.69, -.01, .092, .108], [1.72, -.01, .09, .105], [1.775, -.012, .078, .092], [1.79, -.012, .05, .06]], (_x, y) => y < up(1.722) ? band : felt) }
    if (shape === 'bowler') { face([[1.692, -.008, .1, .114], [1.697, -.008, .13, .145], [1.704, -.008, .13, .145], [1.708, -.008, .095, .11]], felt); face([[1.7, -.008, .092, .107], [1.75, -.01, .09, .103], [1.79, -.012, .066, .076], [1.803, -.012, .03, .035]], (_x, y) => y < up(1.728) ? band : felt) }
    if (shape === 'beret') face([[1.69, -.008, .09, .106], [1.705, -.014, .112, .124], [1.728, -.026, .116, .124], [1.752, -.032, .084, .09], [1.762, -.034, .014, .014], [1.776, -.034, .006, .006]], (_x, y) => y < up(1.698) ? band : felt)
    if (shape === 'beanie') { face([[1.655, -.012, .094, .11], [1.7, -.012, .096, .112]], band); face([[1.692, -.012, .092, .108], [1.735, -.013, .08, .094], [1.772, -.014, .045, .055], [1.782, -.014, .01, .012]], (_x, y) => Math.round(y / .02) % 2 ? felt : shade(felt, .9)); spot(0, 1.795, -.014, .022, .02, .022, '#f3ead6', 7, 4) }
    if (shape === 'cap') { face([[1.675, -.008, .092, .108], [1.72, -.01, .088, .103], [1.755, -.013, .058, .068], [1.766, -.014, .014, .016]], felt); tube([[0, up(1.682), .085 * k, .07 * k, .007], [0, up(1.678), .135 * k, .068 * k, .006], [0, up(1.67), .172 * k, .04 * k, .004]], band, skull, 8) }
    if (shape === 'kerchief') { face([[1.655, -.03, .094, .094], [1.69, -.01, .093, .108], [1.73, -.012, .072, .088], [1.756, -.014, .012, .014]], (x, y, z) => (Math.round(x / .03) + Math.round(y / .025) + Math.round(z / .03)) % 4 ? felt : '#fff3dc'); spot(0, 1.625, -.112, .026, .018, .014, felt, 6, 3); pair(side => spot(side * .02, 1.59, -.122, .01, .03, .008, felt, 5, 3)) }
    if (shape === 'baker') { face([[1.68, -.008, .09, .106], [1.735, -.008, .092, .108]], shade(felt, .93)); face([[1.73, -.008, .098, .114], [1.765, -.01, .122, .134], [1.805, -.012, .118, .128], [1.83, -.014, .07, .078], [1.834, -.014, .02, .02]], felt) }
  }

  const whole = geometry(), at = whole.getAttribute('joint'), index: number[] = [], weight: number[] = []
  for (let i = 0; i < at.count; i++) {
    const bone = at.getZ(i), own = at.getW(i)
    index.push(bone, Math.max(0, parents[bone]!), 0, 0)
    weight.push(own, 1 - own, 0, 0)
  }
  whole.deleteAttribute('joint')
  whole.deleteAttribute('hinge')
  whole.setAttribute('skinIndex', new Uint16BufferAttribute(index, 4))
  whole.setAttribute('skinWeight', new Float32BufferAttribute(weight, 4))
  whole.boundingSphere = new Sphere(new Vector3(0, .95, 0), 1.7)
  return whole
}

// How the body is held: three turns per bone, and how far the hips sink.
type Pose = { turns: Float32Array, sink: number, step: number } // `step`: how far the legs open
export type Gesture = 'idle' | 'wave' | 'reach' | 'hold'
const forward = (pose: Pose, bone: number, x: number, y = 0, z = 0) => { pose.turns[bone * 3] = x; pose.turns[bone * 3 + 1] = y; pose.turns[bone * 3 + 2] = z }

// Shared animations. `t` runs on its own for each person, `stride` counts radians of walking and `pace` is 0..1.
function animate(pose: Pose, gesture: Gesture, t: number, stride: number, pace: number) {
  const { turns, step } = pose, breath = Math.sin(t * 1.7), sway = Math.sin(t * .55), still = 1 - pace
  turns.fill(0)
  forward(pose, 0, 0, .1 * pace * Math.sin(stride), .025 * sway * still)
  forward(pose, 1, .02 + .014 * breath + .07 * pace, -.16 * pace * Math.sin(stride), -.035 * sway * still)
  forward(pose, 2, -.02 - .012 * breath - .05 * pace, (.32 * Math.sin(t * .37) + .16 * Math.sin(t * .83 + 1)) * still, .04 * Math.sin(t * .6) * still)
  for (const [side, arm, leg] of [[-1, 3, 7], [1, 5, 9]] as const) {
    const swing = Math.sin(stride) * side
    forward(pose, arm, (.55 * swing) * pace - .03 * still, 0, side * (.09 + .015 * breath))
    forward(pose, arm + 1, -.18 - .5 * pace * Math.max(.3, -swing), 0, 0)
    // The feet stay flat while the weight shifts from one to the other.
    forward(pose, leg, -.62 * swing * pace * step, 0, (side * .035 - .025 * sway) * still)
    forward(pose, leg + 1, pace * step * (.12 + .95 * Math.max(0, Math.cos(stride) * side) ** 1.5), 0, 0)
  }
  pose.sink = pace * .035 * Math.cos(stride * 2) - .012 * pace
  if (gesture === 'wave') {
    forward(pose, 3, -.25, 0, -2.35 + .1 * Math.sin(t * 9))
    forward(pose, 4, -.1, 0, -.35 - .4 * Math.sin(t * 9))
    turns[2 * 3 + 2]! += .1
  } else if (gesture === 'reach' || gesture === 'hold') {
    const out = gesture === 'reach', bob = .02 * Math.sin(t * 5)
    for (const [side, arm] of [[-1, 3], [1, 5]] as const) {
      forward(pose, arm, (out ? -1 : -.42) + bob, 0, side * (out ? .02 : .06))
      forward(pose, arm + 1, out ? -.45 : -1.12 - bob, 0, side * -.06)
    }
    turns[3]! += out ? .16 : -.05
  }
}

const cloth = new MeshLambertMaterial({ vertexColors: true })

export function createPerson(look: Look) {
  const root = new Group(), tall = look.height ?? (look.child ? 1.2 : 1.7)
  const bones = joints.map(() => new Bone())
  bones.forEach((bone, i) => {
    const [x, y, z] = joints[i]!, parent = parents[i]!, from = joints[parent] ?? [0, 0, 0]
    bone.position.set(x - from[0], y - from[1], z - from[2])
    ;(bones[parent] ?? root).add(bone)
  })
  root.updateMatrixWorld(true)
  const mesh = new SkinnedMesh(geometry(look), cloth)
  mesh.name = 'person'
  mesh.castShadow = mesh.receiveShadow = true
  root.add(mesh)
  mesh.bind(new Skeleton(bones))
  mesh.boundingSphere = mesh.geometry.boundingSphere
  root.scale.setScalar(tall / 1.74)
  // Where something held with both hands goes.
  const hands = new Group()
  hands.position.set(0, 1.03 - joints[1]![1], .4)
  bones[1]!.add(hands)
  const goal: Pose = { turns: new Float32Array(joints.length * 3), sink: 0, step: look.bottom[0] === 'skirt' || look.bottom[0] === 'dress' ? .62 : 1 }, now = goal.turns.slice()
  let sink = 0, started = false, stride = 0
  return {
    root, hands, tall,
    // `speed` in metres per second along the ground.
    update(dt: number, seconds: number, gesture: Gesture, speed = 0) {
      stride += dt * speed * 4.6 / tall * 1.7
      animate(goal, gesture, seconds, stride, Math.min(1, speed / 1.6))
      const follow = started ? 1 - Math.exp(-(speed > .1 ? 16 : 9) * dt) : 1
      started = true
      for (let i = 0; i < now.length; i++) now[i]! += (goal.turns[i]! - now[i]!) * follow
      sink += (goal.sink - sink) * follow
      bones.forEach((bone, i) => bone.rotation.set(now[i * 3]!, now[i * 3 + 1]!, now[i * 3 + 2]!))
      bones[0]!.position.y = joints[0]![1] + sink
    },
    dispose() { mesh.geometry.dispose(); mesh.skeleton.dispose() },
  }
}
export type Person = ReturnType<typeof createPerson>
