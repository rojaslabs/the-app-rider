import { BufferGeometry, Float32BufferAttribute, Mesh, MeshLambertMaterial } from 'three'
import { bindClimate, climateUniforms } from './climate'
import { biome } from './ground'
import { groundHeight, height, overpass } from './relief'
import { onBridge, roadAt, roadsNear, routes, townRoad, type Route } from './roads'

// Painted in the shader from metres across and along, so lines stay crisp at any distance.
class RoadMaterial extends MeshLambertMaterial {
  constructor() {
    super({ flatShading: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    this.onBeforeCompile = shader => {
      bindClimate(shader.uniforms)
      shader.vertexShader = 'attribute vec4 lane;\nattribute vec3 land;\nvarying vec3 vLand;\nattribute float marked;\nvarying vec4 vLane;\nvarying float vMarked;\nvarying vec2 vAt;\n'
        + shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvLane = lane; vLand = land; vMarked = marked; vAt = position.xz;')
      shader.fragmentShader = 'varying vec4 vLane;\nvarying vec3 vLand;\nvarying float vMarked;\nvarying vec2 vAt;\n' + climateUniforms
        + shader.fragmentShader.replace('#include <color_fragment>', `
        float across = abs(vLane.x), along = vLane.y, halfWidth = vLane.z, kind = vLane.w;
        float soft = max(fwidth(across), .004);
        float fine = grain(vAt * 21.), broad = grain(vAt * .9), wide = grain(vAt * .17);
        float edge = across - halfWidth + (broad - .5) * (kind > .5 ? .5 : .12);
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
          surface = vec3(.084, .105, .147) * (.86 + .22 * fine + .16 * wide);
          float wheel = smoothstep(.6, .0, abs(abs(across - halfWidth * .5) - .8));
          surface *= 1. - .1 * wheel;
          float seam = smoothstep(.022 + soft, .012, abs(across - halfWidth * .72 - .2 * sin(along * .21) - .05 * sin(along * 2.3)))
            * step(.1, sin(along * .13));
          surface *= 1. - .3 * seam;
          float line = smoothstep(.055 + soft, .055 - soft, abs(across - halfWidth + .34));
          surface = mix(surface, vec3(.68, .68, .61) * (.85 + .2 * fine), line * vMarked * .88);
          float dash = halfWidth > 4. ? smoothstep(-.1, .1, sin(along * 1.0472) + .15) : 1.;
          float centre = halfWidth > 4. ? across - .0 : abs(across - .13);
          float yellow = smoothstep(.065 + soft, .065 - soft, centre) * dash;
          surface = mix(surface, vec3(1., .55, .09) * (.86 + .2 * fine), yellow * vMarked * .92);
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

function ribbon(route: Route, rank: number) {
  const half = route.width / 2, edge = half + .9
  const stations = [-edge, -half, -half / 2, 0, half / 2, half, edge]
  const { deadEnd } = route
  const lands: number[] = [], positions: number[] = [], lanes: number[] = [], marked: number[] = [], indices: number[] = []
  const rows: { x: number, z: number, s: number, nx: number, nz: number }[] = []
  route.points.forEach((p, i) => {
    const n = route.points.length
    const before = route.points[i ? i - 1 : route.closed ? n - 2 : 0]!, after = route.points[i < n - 1 ? i + 1 : route.closed ? 1 : i]!
    const dx = after.x - before.x, dz = after.z - before.z, l = Math.hypot(dx, dz)
    rows.push({ x: p.x, z: p.z, s: p.s, nx: -dz / l, nz: dx / l })
  })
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
    for (const station of stations) {
      // The deck has no verge: it ends at the kerb.
      const side = onBridge(z) || overpass({ x, z }) ? Math.max(-half, Math.min(half, station)) : station
      const p = { x: x + nx * side, z: z + nz * side }
      const outer = Math.abs(side) > half
      const deck = onBridge(p.z)
      const under = townRoad(p) < 5 ? undefined : roadAt(p, 0)
      // Another road already covers this spot: tuck this one just below it.
      const covered = under && under.route !== route
      const y = outer && !deck && !covered ? groundHeight(p) - .04
        : outer && deck ? height({ x: x + nx * Math.sign(side) * (half - .05), z: z + nz * Math.sign(side) * (half - .05) }) : height(p)
      positions.push(p.x, y + .016 - rank * .002 - (covered ? .03 : 0), p.z)
      lands.push(...biome(p.x, p.z))
      // Trails that lead nowhere else fade into the grass.
      const taper = deadEnd && route.surface === 'trail' ? Math.sqrt(Math.min(1, Math.max(0, (route.length - s - .6) / 3.4))) : 1
      // No verge where one street opens into another.
      const open = covered && route.surface === 'street' && under.route.surface === 'street' ? 1.5 : 0
      lanes.push(side, s, half * taper - (1 - taper) + open, route.surface === 'trail' ? 1 : 0)
      const crossing = townRoad(p) < 6.2 || [...roadsNear(p)].some(hit =>
        hit.route !== route && hit.route.surface === 'street' && hit.distance - hit.route.width / 2 < .6)
      marked.push(crossing || route.name === 'station' ? 0 : 1)
      if (!covered && townRoad(p) > 4.55) own = true
    }
    keep.push(own)
  }
  const width = stations.length
  for (let i = 1; i < fine.length; i++) {
    if (!keep[i] || !keep[i - 1]) continue
    for (let j = 1; j < width; j++) {
      const a = (i - 1) * width + j - 1, b = a + 1, c = i * width + j - 1, d = c + 1
      indices.push(a, b, c, b, d, c)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('lane', new Float32BufferAttribute(lanes, 4))
  geometry.setAttribute('land', new Float32BufferAttribute(lands, 3))
  geometry.setAttribute('marked', new Float32BufferAttribute(marked, 1))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function roadMeshes() {
  const material = new RoadMaterial()
  return routes.map((route, rank) => {
    const mesh = new Mesh(ribbon(route, Math.min(rank, 5)), material)
    mesh.name = 'road-' + route.name
    mesh.receiveShadow = true
    return mesh
  })
}
