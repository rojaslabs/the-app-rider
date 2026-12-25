import { Color, IcosahedronGeometry, MeshLambertMaterial } from 'three'

export type Ball = 'soccer' | 'basket' | 'volley' | 'rugby'
export type BallKind = {
  radius: number // metres, a little bigger than the real ones so that they can be told apart
  long?: number // metres from the middle to each end, along its own X axis, when it is not round
  bounce: number // share of the speed it comes back up with
  drive: number // how much of the speed of the bicycle it takes
  roll: number // m/s lost every second on the ground
  drag: number // share of the speed the air takes every second
  // GLSL: the colour towards `p`, a point on a sphere of radius 1.
  skin: string
}
const rgb = (hex: string) => { const { r, g, b } = new Color(hex); return `vec3(${[r, g, b].map(v => v.toFixed(4)).join(',')})` }
// A dark line where `at` comes near zero, as thin as the screen allows.
const seam = 'float line(float at, float wide) { float soft = fwidth(at) + .002; return 1. - smoothstep(wide, wide + soft, abs(at)); }'

// The middle of every face of a football: 12 pentagons and 20 hexagons, opposite ones in pairs.
const g = (1 + Math.sqrt(5)) / 2, turns = <T>([a, b, c]: readonly [T, T, T]) => [[a, b, c], [c, a, b], [b, c, a]] as const
const pentagons = [1, -1].flatMap(s => turns([0, 1, s * g] as const))
const hexagons = [...[1, -1].flatMap(s => [1, -1].map(t => [1, s, t] as const)), ...[1, -1].flatMap(s => turns([1 / g, 0, s * g] as const))]
const faces = (list: readonly (readonly [number, number, number])[], name: string, far: number) => list.map(v => {
  const l = Math.hypot(...v)
  return `reach(abs(dot(p, vec3(${v.map(o => (o / l).toFixed(5)).join(',')}))) / ${far.toFixed(5)}, ${name}, first, second, which);`
}).join('\n')

export const balls: Readonly<Record<Ball, BallKind>> = {
  soccer: {
    radius: .135, bounce: .6, drive: 1.3, roll: 1.5, drag: .12,
    skin: `
      void reach(float d, float kind, inout float first, inout float second, inout float which) {
        if (d > first) { second = first; first = d; which = kind; } else second = max(second, d);
      }
      vec3 skin(vec3 p) {
        float first = 0., second = 0., which = 0.;
        ${faces(pentagons, '1.', 2.32744)}
        ${faces(hexagons, '0.', 2.26728)}
        // Each panel is a little puffed up, so it darkens towards the stitches.
        float edge = first - second;
        vec3 panel = mix(${rgb('#fcfcfb')}, ${rgb('#101114')}, which) * mix(.8, 1., smoothstep(0., .035, edge));
        return mix(panel, ${rgb('#a3a4aa')}, line(edge, .0025) * (1. - .7 * which));
      }`,
  },
  basket: {
    radius: .15, bounce: .74, drive: 1.1, roll: 1.3, drag: .06,
    // Two great circles and a loop on each side.
    skin: `
      vec3 skin(vec3 p) {
        float dark = max(max(line(p.x, .028), line(p.y, .028)), line(abs(p.x) - .52 - .34 * p.y * p.y, .032));
        return mix(${rgb('#e07a2c')}, ${rgb('#33201a')}, dark);
      }`,
  },
  volley: {
    radius: .13, bounce: .66, drive: 1.4, roll: 2.1, drag: .5,
    // Six groups of three strips, each one across its neighbours.
    skin: `
      vec3 skin(vec3 p) {
        vec3 a = abs(p);
        float u, side;
        if (a.x >= a.y && a.x >= a.z) { u = p.y / a.x; side = a.x - max(a.y, a.z); }
        else if (a.y >= a.z) { u = p.z / a.y; side = a.y - max(a.x, a.z); }
        else { u = p.x / a.z; side = a.z - max(a.x, a.y); }
        u = atan(u) / .785398;
        vec3 strip = u > .3333 ? ${rgb('#2f6fc4')} : u < -.3333 ? ${rgb('#ffd23e')} : ${rgb('#fdf8ea')};
        return mix(strip, ${rgb('#5a6472')}, .75 * max(line(abs(u) - .3333, .03), line(side, .016)));
      }`,
  },
  rugby: {
    radius: .115, long: .175, bounce: .58, drive: 1.15, roll: 2.6, drag: .12,
    // Four panels sewn from end to end, green points and a thin ring next to each.
    skin: `
      vec3 skin(vec3 p) {
        float along = abs(p.x), round = length(p.yz) + .001;
        vec3 panel = mix(${rgb('#fbf8ef')}, ${rgb('#17734a')}, smoothstep(.70, .70 + fwidth(along) + .002, along));
        panel = mix(panel, ${rgb('#f2b632')}, line(along - .62, .022));
        return mix(panel, ${rgb('#6b6f76')}, .8 * line(min(abs(p.y), abs(p.z)) / round, .02) * step(along, .97));
      }`,
  },
}

export function ballShape(kind: Ball) {
  const { radius, long = radius } = balls[kind]
  return new IcosahedronGeometry(1, 5).scale(long, radius, radius)
}
// How high the middle of a ball stands over the ground when its long axis climbs `rise` (0..1) of the way up.
export const stand = ({ radius, long = radius }: BallKind, rise: number) => Math.sqrt(radius ** 2 + (long ** 2 - radius ** 2) * rise ** 2)

// The pattern is worked out on the spot instead of coming from a picture: sharp from any distance.
export function ballMaterial(kind: Ball) {
  const material = new MeshLambertMaterial(), { radius, long = radius } = balls[kind]
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vBall;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBall = position;')
    shader.fragmentShader = `varying vec3 vBall;\n${seam}\n${balls[kind].skin}\n` + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = skin(normalize(vBall / vec3(${[long, radius, radius].map(v => v.toFixed(4)).join(',')})));`)
  }
  material.customProgramCacheKey = () => 'ball-' + kind
  return material
}
