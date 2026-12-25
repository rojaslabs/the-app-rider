import { BufferGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial } from 'three'
import type { Point } from '../core/contracts'
import { bindClimate, climateUniforms, wetGround } from './climate'
import { island } from '../data/island'
import { biome } from './ground'
import { groundHeight, height, overpass } from './relief'
import { handedOver, offAsphalt, spotAt, type Junction, type Spot } from './junctions'
import { smooth } from './landform'
import { onBridge, roadAt, roadsNear, routes, townRoad, type Route } from './roads'

// Painted in the shader from metres across and along, so lines stay crisp at any distance.
class RoadMaterial extends MeshLambertMaterial {
  constructor() {
    super({ flatShading: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    this.onBeforeCompile = shader => {
      bindClimate(shader.uniforms)
      shader.vertexShader = 'attribute float rim;\nattribute vec3 gate;\nvarying float vRim;\nvarying vec3 vGate;\nattribute vec4 lane;\nattribute vec3 land;\nvarying vec3 vLand;\nattribute float marked;\nvarying vec4 vLane;\nvarying float vMarked;\nvarying vec2 vAt;\n'
        + shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvRim = rim; vGate = gate; vLane = lane; vLand = land; vMarked = marked; vAt = position.xz;')
      shader.fragmentShader = 'varying float vRim;\nvarying vec3 vGate;\nvarying vec4 vLane;\nvarying vec3 vLand;\nvarying float vMarked;\nvarying vec2 vAt;\n' + climateUniforms + wetGround
        + shader.fragmentShader.replace('#include <color_fragment>', `
        // Each sheet of a junction keeps to its own side.
        if (vGate.y < 0.) discard;
        // No grass hanging beyond the edges of the elevated junction.
        if (vAt.y < -29. && vAt.y > ${island.landing.toFixed(1)} && vRim > .1) discard;
        float across = abs(vLane.x), along = vLane.y, halfWidth = vLane.z, kind = vLane.w;
        float soft = max(fwidth(across), .004);
        float fine = grain(vAt * 21.), broad = grain(vAt * .9), wide = grain(vAt * .17);
        float edge = vRim + (broad - .5) * (kind > .5 ? .5 : .12);
        // The same mix as the ground around it, so the verge has no visible border.
        vec3 grass = vLand * (.76 + .22 * grain(vAt * .23) + .16 * grain(vAt * 1.9) + .12 * grain(vAt * 9.));
        vec3 surface;
        if (kind > .5) {
          // Packed gravel with two worn ruts and a grassy crown.
          surface = vec3(.505, .31, .134) * (.82 + .26 * fine + .16 * wide);
          float rut = smoothstep(.42, .1, abs(across - .62));
          surface *= 1. - .17 * rut;
          surface = mix(surface, grass * .9, .55 * smoothstep(.34, .1, across + (broad - .5) * .5) * smoothstep(.4, .7, broad));
        } else {
          // Smoother where it meets the streets of the villa.
          float calm = smoothstep(.36, .5, vGate.z);
          surface = vec3(.084, .105, .147) * mix(.86 + .22 * fine + .16 * wide, .99, calm);
          float wheel = smoothstep(.6, .0, abs(abs(across - halfWidth * .5) - .8));
          surface *= 1. - .1 * wheel * (1. - calm);
          float seam = smoothstep(.022 + soft, .012, abs(across - halfWidth * .72 - .2 * sin(along * .21) - .05 * sin(along * 2.3)))
            * step(.1, sin(along * .13));
          surface *= 1. - .3 * seam * (1. - calm);
          float line = smoothstep(.055 + soft, .055 - soft, abs(vRim + vGate.z));
          surface = mix(surface, vec3(.68, .68, .61) * (.85 + .2 * fine), line * vMarked * .88);
          float dash = halfWidth > 4. ? smoothstep(-.1, .1, sin(along * 1.0472) + .15) : 1.;
          float centre = halfWidth > 4. ? across - .0 : abs(across - .13);
          float yellow = smoothstep(.065 + soft, .065 - soft, centre) * dash;
          surface = mix(surface, vec3(1., .55, .09) * (.86 + .2 * fine), yellow * vMarked * .92 * smoothstep(1.2, 1.2 + soft, vGate.x));
          // Whoever comes from the side road waits here.
          float halt = smoothstep(.6 - soft, .6, vGate.x) * smoothstep(1.02, 1.02 - soft, vGate.x) * smoothstep(.3, .3 + soft, vLane.x) * smoothstep(-.42, -.42 - soft, vRim);
          surface = mix(surface, vec3(.68, .68, .61) * (.85 + .2 * fine), halt * vMarked * .88);
          // Paint the island's four zebra crossings on the asphalt itself, like the centre line.
          float dx = abs(vAt.x - ${island.x.toFixed(1)}), dz = abs(vAt.y - (${island.z.toFixed(1)}));
          if (dx < 4.5 && min(abs(dz - 12.), abs(dz - 62.)) < 1.25) {
            float stripe = 1. - smoothstep(.23 - soft, .23 + soft, abs(mod(dx + .42, .84) - .42));
            surface = mix(surface, vec3(.8, .8, .72), stripe * .94);
          }
        }
        vec3 verge = mix(vec3(.40, .29, .15) * (.8 + .3 * fine), grass, smoothstep(.05, .6, edge));
        diffuseColor.rgb = mix(surface, verge, smoothstep(-soft, soft + .02, edge));
      `).replace('#include <opaque_fragment>', `
        outgoingLight = soak(outgoingLight, vAt, wet * (kind > .5 ? .55 : 1.) * smoothstep(.2, -.1, edge), normal, vViewPosition);
        #include <opaque_fragment>
      `)
    }
  }
}

// Verges take the colour of the land, or of the trail that starts there.
const gravel = [.53, .335, .15] as const
const verge = (p: Point) => roadAt(p, 1.3)?.route.surface === 'trail' ? gravel : lawn(p)
// Around the villa the grass is part of a painted map, a little greener than the rest.
function lawn({ x, z }: Point) {
  const inside = smooth(Math.min(x + 42, 86 - x, z + 42, 86 - z) / 6.4), wild = biome(x, z)
  return inside ? [.33, .465, .095].map((green, k) => wild[k]! + (green - wild[k]!) * inside) : wild
}

// A stretch between two points of a route.
function ribbon(route: Route, rank: number, first: number, last: number) {
  const half = route.width / 2, edge = half + .9
  const stations = [-edge, -half, -half / 2, 0, half / 2, half, edge]
  const { deadEnd } = route
  const lands: number[] = [], positions: number[] = [], lanes: number[] = [], marked: number[] = [], rims: number[] = [], gates: number[] = [], indices: number[] = []
  // Gravel spreads out where it runs onto a street, or into a wider trail.
  const flare = (s: number) => route.surface === 'street' ? 0 : [true, false].reduce((most, first) => {
    if (!first && deadEnd) return most
    const tip = route.points[first ? 0 : route.points.length - 1]!, main = roadsNear(tip).filter(o => o.route !== route && o.distance < 1.5)[0], from = (first ? s : route.length - s) - (main?.route.width ?? (townRoad(tip) < 5 ? 10 : 0)) / 2
    return Math.max(most, main || townRoad(tip) < 5 ? (main?.route.surface === 'trail' ? 1.1 : 1.7) * (1 - smooth(from / 3.4)) ** 1.5 : 0)
  }, 0)
  const rows: { x: number, z: number, s: number, nx: number, nz: number }[] = []
  for (let i = first; i <= last; i++) {
    const p = route.points[i]!, n = route.points.length
    const before = route.points[i ? i - 1 : route.closed ? n - 2 : 0]!, after = route.points[i < n - 1 ? i + 1 : route.closed ? 1 : i]!
    const dx = after.x - before.x, dz = after.z - before.z, l = Math.hypot(dx, dz)
    rows.push({ x: p.x, z: p.z, s: p.s, nx: -dz / l, nz: dx / l })
  }
  // Halfway rows follow crests, rollers and junctions more closely.
  const fine = rows.flatMap((a, i) => {
    const b = rows[i + 1]
    if (!b) return [a]
    return [0, 1, 2].map(k => {
      const t = k / 3, mix = (u: number, v: number) => u + (v - u) * t
      return { x: mix(a.x, b.x), z: mix(a.z, b.z), s: mix(a.s, b.s), nx: mix(a.nx, b.nx), nz: mix(a.nz, b.nz) }
    })
  })
  const keep: boolean[] = []
  for (const { x, z, s, nx, nz } of fine) {
    let own = false
    const wider = flare(s)
    for (const place of stations) {
      const station = Math.abs(place) > half ? place + Math.sign(place) * wider : place * (1 + wider / half)
      // The deck has no verge: it ends at the kerb.
      const side = onBridge(z) || overpass({ x, z }) ? Math.max(-half, Math.min(half, station)) : station
      const p = { x: x + nx * side, z: z + nz * side }
      const outer = Math.abs(side) > half + wider + .001
      const deck = onBridge(p.z)
      const under = townRoad(p) < 5 ? undefined : roadAt(p, 0)
      // Another road already covers this spot: tuck this one just below it.
      const covered = under && under.route !== route
      const y = outer && !deck && !covered ? groundHeight(p) - .04
        : outer && deck ? height({ x: x + nx * Math.sign(side) * (half - .05), z: z + nz * Math.sign(side) * (half - .05) }) : height(p)
      positions.push(p.x, y + .016 + (outer ? 0 : .02 * wider) - rank * .002 - (covered ? .03 : 0), p.z)
      lands.push(...route.surface === 'street' && outer ? verge(p) : lawn(p))
      // Trails that lead nowhere else fade into the grass.
      const taper = deadEnd && route.surface === 'trail' ? Math.sqrt(Math.min(1, Math.max(0, (route.length - s - .3) / (route.length < 15 ? 1 : 3.4)))) : 1
      // No verge where one street opens into another.
      const open = covered && route.surface === under.route.surface ? 1.5 : 0, wide = (half + wider) * taper - (1 - taper) + open
      lanes.push(side, s, wide, route.surface === 'trail' ? 1 : 0)
      rims.push(Math.abs(side) - wide)
      // Gravel stops exactly where asphalt begins.
      gates.push(99, route.surface === 'trail' ? offAsphalt(p) + .02 : 1, .34)
      marked.push(route.name === 'station' ? 0 : 1)
      if (!covered && townRoad(p) > 4.55) own = true
    }
    keep.push(own && !handedOver(route, { x, z }, s))
  }
  const width = stations.length
  for (let i = 1; i < fine.length; i++) {
    if (!keep[i] || !keep[i - 1]) continue
    for (let j = 1; j < width; j++) {
      const a = (i - 1) * width + j - 1, b = a + 1, c = i * width + j - 1, d = c + 1
      indices.push(a, b, c, b, d, c)
    }
  }
  return surfaceOf({ positions, lanes, lands, marked, rims, gates, indices })
}

type Sheet = Record<'positions' | 'lanes' | 'lands' | 'marked' | 'rims' | 'gates' | 'indices', number[]>
function surfaceOf({ positions, lanes, lands, marked, rims, gates, indices }: Sheet) {
  const geometry = new BufferGeometry()
  for (const [name, values, size] of [['position', positions, 3], ['lane', lanes, 4], ['land', lands, 3], ['marked', marked, 1], ['rim', rims, 1], ['gate', gates, 3]] as const)
    geometry.setAttribute(name, new Float32BufferAttribute(values, size))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// The surface of a junction on a fine grid: one sheet painted along the main road and another along
// the side roads, cut where one gives way to the other.
export function* junctionMesh(o: Junction): Generator<void, Mesh> {
  const step = .5, n = Math.ceil(2 * o.radius / step), west = Math.floor((o.x - o.radius) / step) * step, north = Math.floor((o.z - o.radius) / step) * step
  const spots: (Spot | undefined)[] = [], heights: number[] = [], lands: (readonly number[])[] = []
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const p = { x: west + i * step, z: north + j * step }, spot = Math.hypot(p.x - o.x, p.z - o.z) < o.radius ? spotAt(o, p) : undefined, used = spot && spot.rim < 1.6
      spots.push(used ? spot : undefined)
      heights.push(used ? spot.rim > 0 && !onBridge(p.z) ? Math.min(height(p), groundHeight(p) + .1) : height(p) : 0)
      lands.push(used ? spot.rim > 0 ? verge(p) : lawn(p) : [])
    }
    yield
  }
  const sheet: Sheet = { positions: [], lanes: [], lands: [], marked: [], rims: [], gates: [], indices: [] }
  for (const arm of [undefined, ...o.arms]) {
    if (!arm && !o.host) continue
    const base = sheet.positions.length / 3, ids = new Map<number, number>()
    const vertex = (k: number) => {
      const known = ids.get(k)
      if (known !== undefined) return known
      const { rim, out, host, arms } = spots[k]!, i = k % (n + 1), j = Math.floor(k / (n + 1)), id = base + ids.size
      ids.set(k, id)
      sheet.positions.push(west + i * step, heights[k]! + (rim > .4 ? -.004 : .018), north + j * step)
      sheet.lands.push(...lands[k]!)
      sheet.rims.push(rim)
      if (arm) {
        const { route, first, half } = arm, { hit, s } = arms.find(q => q.arm === arm) ?? { hit: { side: 0 }, s: 0 }
        // Right of whoever drives towards the main road.
        sheet.lanes.push(hit.side * (first ? -1 : 1), s, half, 0)
        sheet.marked.push(route.name === 'station' ? 0 : 1)
        // In the villa the main road is part of the painted ground, pavement included.
        sheet.gates.push(out, o.host ? out : Math.min(out + .95, out < 2.6 ? (.03 - rim) * 2 : 1), o.host ? .34 : .34 + .21 * (1 - smooth(out / 3.8)))
      } else {
        sheet.lanes.push(host.side, host.s, o.half, 0)
        sheet.marked.push(1)
        sheet.gates.push(99, arms.length ? -out : 1, .34)
      }
      return id
    }
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i, corners = [a, a + 1, a + n + 1, a + n + 2], here = corners.map(k => spots[k])
        if (here.some(q => !q)) continue
        const all = here as Spot[]
        if (all.every(q => q.rim > 1) || (arm ? all.every(q => q.out < -1) || all.find(q => q.arms.length)?.arms[0]!.arm !== arm || all.some(q => !q.arms.some(b => b.arm === arm)) : all.every(q => q.arms.length && q.out > 0))) continue
        const [c0, c1, c2, c3] = corners.map(vertex) as [number, number, number, number]
        sheet.indices.push(c0, c2, c1, c1, c2, c3)
      }
      if (j % 8 === 0) yield
    }
  }
  const mesh = new Mesh(surfaceOf(sheet), surface ??= new RoadMaterial())
  mesh.name = 'road-junction'
  mesh.receiveShadow = true
  return mesh
}

// Roads come in stretches of about fifty metres, so the far ones can wait.
export type Stretch = { route: Route, rank: number, first: number, last: number, x: number, z: number }
export const stretches: readonly Stretch[] = routes.flatMap((route, rank) => {
  if (route.name === 'pier') return []
  const pieces = route.points.length - 1, count = Math.max(1, Math.round(pieces / 16))
  return Array.from({ length: count }, (_, k) => {
    const first = Math.round(pieces * k / count), last = Math.round(pieces * (k + 1) / count), { x, z } = route.points[(first + last) >> 1]!
    return { route, rank, first, last, x, z }
  })
})

let surface: RoadMaterial | undefined
export function roadMesh({ route, rank, first, last }: Stretch) {
  const mesh = new Mesh(ribbon(route, Math.min(rank, 5), first, last), surface ??= new RoadMaterial())
  mesh.name = 'road-' + route.name
  mesh.receiveShadow = true
  return mesh
}
