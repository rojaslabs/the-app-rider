import { BufferAttribute, BufferGeometry, CustomBlending, DstColorFactor, Mesh, ShaderMaterial, SrcColorFactor } from 'three'
import type { Point, Surface, Terrain } from '../core/contracts'
import { beachSand } from '../data/island'
import { floorAt, lagoonAt } from './country'
import { paved } from './islandPlan'
import { fieldsNear } from './fields'
import { natural } from './landform'
import { roadAt, townRoad } from './roads'

// What the wheels are on, as far as a tyre can tell.
export type Ground = 'asphalt' | 'paving' | 'boards' | 'gravel' | 'sand' | 'grass' | 'soil' | 'rock'
export function groundAt(p: Point, surface: Surface): Ground {
  if (surface === 'street') return roadAt(p, 0)?.route.name === 'pier' ? 'boards' : 'asphalt'
  if (surface === 'trail') return 'gravel'
  if (townRoad(p) < 6.92) return 'paving'
  const floor = floorAt(p.x, p.z)
  if (floor && floor.amount > .5) return floor.kind
  if (p.z < -100 && natural(p.x, p.z) >= 1.8 && beachSand(p.x, p.z) < .5) return paved(p.x, p.z) ? 'paving' : 'grass'
  if (p.z < -25) return 'sand'
  if (Math.abs(lagoonAt(p.x, p.z) - .98) < .15) return 'gravel'
  if (fieldsNear(p.x, p.z).some(f => Math.abs(p.x - f.x) < f.w && Math.abs(p.z - f.z) < f.d)) return 'soil'
  return natural(p.x, p.z) > 62 ? 'rock' : 'grass'
}

export type Tint = readonly [r: number, g: number, b: number]
// A mark multiplies the colour already on the ground, light and shade included: rubber blackens
// asphalt, a locked wheel digs damp earth out of gravel and tears brown turf out of a meadow.
// `loose` ground is pushed up into a pale ridge on both sides.
const marks: Record<Ground, { skid: Tint, roll?: Tint, power: number, loose: number, dust: string, torn: string }> = {
  asphalt: { skid: [.38, .38, .41], power: .92, loose: 0, dust: '#c9c4bb', torn: '#b9b6b2' },
  paving: { skid: [.47, .45, .44], power: .8, loose: 0, dust: '#d6cdbb', torn: '#b5ada2' },
  boards: { skid: [.5, .44, .4], power: .78, loose: 0, dust: '#c7ab86', torn: '#a88c68' },
  gravel: { skid: [.58, .5, .43], roll: [.8, .75, .69], power: .9, loose: 1, dust: '#dcbd8d', torn: '#b8935f' },
  sand: { skid: [.74, .67, .56], roll: [.85, .8, .71], power: .95, loose: 1, dust: '#dcc592', torn: '#cbb07c' },
  grass: { skid: [.76, .5, .62], roll: [.85, .92, .79], power: .92, loose: .55, dust: '#86a04a', torn: '#8d6f47' },
  soil: { skid: [.62, .56, .5], roll: [.77, .73, .68], power: .9, loose: 1, dust: '#b39263', torn: '#8a6a45' },
  rock: { skid: [.55, .53, .52], power: .6, loose: 0, dust: '#c4b8a4', torn: '#a89a86' },
}
export const dustOf = (ground: Ground, skidding: boolean) => marks[ground][skidding ? 'torn' : 'dust']

const wetTrail: Tint = [.66, .69, .74]
// Colour factor and strength of the mark a wheel leaves, 0 for none.
export function markOf(ground: Ground, skid: number, wet = 0, soaked = 0): { tint: Tint, power: number, loose: number } {
  const { skid: dug, roll, power, loose } = marks[ground]
  if (skid > .02) {
    // Rubber hardly takes on a wet road; mud takes all the better.
    const grip = loose ? 1 + .15 * wet : 1 - .65 * wet, muddy = loose ? 1 - .14 * wet : 1
    return { tint: [dug[0] * muddy, dug[1] * muddy, dug[2] * muddy], power: Math.min(1, power * (.35 + .65 * Math.min(1, skid * 1.5)) * grip), loose: loose * (.4 + .6 * skid) }
  }
  if (roll) return { tint: roll, power: .55 + .25 * wet, loose: loose * .35 }
  return { tint: wetTrail, power: soaked > .05 ? .6 * soaked : 0, loose: 0 }
}

export type Pass = Point & { power: number, tint: Tint, loose: number, half: number }
const strips = 640, gap = .13

// Tyre marks as ribbons lying on the ground. The oldest fade out as new ones are laid.
export function createTracks(terrain: Pick<Terrain, 'height'>) {
  const geometry = new BufferGeometry(), size = strips * 4
  const put = (name: string, n: number) => {
    const attribute = new BufferAttribute(new Float32Array(size * n), n)
    geometry.setAttribute(name, attribute)
    return attribute
  }
  const position = put('position', 3), tint = put('tint', 3), trace = put('trace', 4), born = put('born', 1)
  geometry.setIndex(Array.from({ length: strips }, (_, i) => [0, 1, 2, 1, 3, 2].map(k => i * 4 + k)).flat())
  const head = { value: 0 }
  const material = new ShaderMaterial({
    // Twice the product of both colours: one half leaves the ground as it is, less darkens it and
    // more lightens it.
    blending: CustomBlending, blendSrc: DstColorFactor, blendDst: SrcColorFactor, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { head },
    vertexShader: `
      attribute vec3 tint; attribute vec4 trace; attribute float born;
      uniform float head;
      varying vec3 vTint; varying vec4 vTrace; varying vec2 vAt; varying float vFade;
      void main() {
        vTint = tint; vTrace = trace; vAt = position.xz;
        vFade = smoothstep(1., .72, (head - born) / ${strips.toFixed(1)});
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 vTint; varying vec4 vTrace; varying vec2 vAt; varying float vFade;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float grain(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
      }
      void main() {
        // trace: across (-1..1), metres along, strength and looseness.
        float side = abs(vTrace.x), rough = grain(vAt * 37.), streak = grain(vec2(vTrace.x * 5. + 9., vTrace.y * 1.7));
        float ragged = side + (rough - .5) * mix(.18, .5, vTrace.w);
        float texture = mix(.66 + .5 * streak * rough + .2 * streak, .8 + .3 * rough, vTrace.w);
        float amount = vTrace.z * vFade * smoothstep(1., .62, ragged) * texture;
        vec3 change = mix(vec3(1.), vTint, clamp(amount, 0., 1.));
        // Loose ground piles up along the edges and catches the light.
        change *= 1. + .2 * vTrace.w * vTrace.z * vFade * smoothstep(.55, .8, ragged) * smoothstep(1.05, .85, side);
        gl_FragColor = vec4(change * .5, 1.);
      }`,
  })
  const mesh = new Mesh(geometry, material)
  mesh.name = 'tracks'
  mesh.frustumCulled = false
  // Below water, dust and anything else that is see-through.
  mesh.renderOrder = -1

  type Edge = { left: readonly [number, number, number], right: readonly [number, number, number] }
  let next = 0, last: { p: Point, pass: Pass, edge?: Edge, strip: number, along: number } | undefined
  const across = (p: Point, nx: number, nz: number, half: number): Edge => {
    const at = (s: number) => { const x = p.x + nx * half * s, z = p.z + nz * half * s; return [x, terrain.height({ x, z }) + .012, z] as const }
    return { left: at(-1), right: at(1) }
  }
  function changed(first: number) {
    for (const [attribute, n] of [[position, 3], [tint, 3], [trace, 4], [born, 1]] as const) {
      attribute.addUpdateRange(first * n, 4 * n)
      attribute.needsUpdate = true
    }
  }
  function finish() {
    // The mark thins out instead of ending in a square cut.
    if (last && last.strip >= 0) {
      for (const k of [2, 3]) trace.setZ(last.strip * 4 + k, 0)
      changed(last.strip * 4)
    }
    last = undefined
  }
  // Follows the wheel. Call it every frame, with nothing when it leaves no mark.
  function lay(pass?: Pass) {
    if (!pass || pass.power <= .01) { finish(); return }
    last ??= { p: pass, pass, strip: -1, along: 0 }
    const dx = pass.x - last.p.x, dz = pass.z - last.p.z, l = Math.hypot(dx, dz)
    if (l > 2) { finish(); return }
    if (l < gap) return
    const nx = -dz / l, nz = dx / l, strip = next % strips, along = last.along
    const start = last.edge ?? across(last.p, nx, nz, last.pass.half), end = across(pass, nx, nz, pass.half)
    const from = last.edge ? last.pass : { ...last.pass, power: 0 }
    const corners = [[start.left, from, -1, 0], [start.right, from, 1, 0], [end.left, pass, -1, l], [end.right, pass, 1, l]] as const
    corners.forEach(([at, look, side, on], k) => {
      const i = strip * 4 + k
      position.setXYZ(i, ...at)
      tint.setXYZ(i, ...look.tint)
      trace.setXYZW(i, side, along + on, look.power, look.loose)
      born.setX(i, next)
    })
    changed(strip * 4)
    head.value = next++
    last = { p: { x: pass.x, z: pass.z }, pass, edge: end, strip, along: along + l }
  }
  return { mesh, lay, get count() { return Math.min(next, strips) } }
}
