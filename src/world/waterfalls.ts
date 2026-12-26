import {
  BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, LinearFilter, Matrix4, Mesh,
  MeshLambertMaterial, MeshStandardMaterial, Quaternion, Sprite, SpriteMaterial, Vector2, Vector3, Vector4,
} from 'three'
import { bindClimate, climateUniforms } from './climate'
import { botanicPond, canyonOasis, tulipCanal } from './country'
import { createSurfaceMaps } from './normals'
import { pools } from './pools'
import { forestBrookFlows, forestBrookSources } from './mysticBrooks'
import { basins, height } from './relief'
import { courses, landings, type Flow } from './water'

// Noise that repeats every 89 cells: after an hour of play plain noise would run out of digits.
const torrent = `
  float torrent(vec2 p) {
    vec2 i = mod(floor(p), 89.), j = mod(i + 1., 89.), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash21(i), hash21(vec2(j.x, i.y)), f.x), mix(hash21(vec2(i.x, j.y)), hash21(j), f.x), f.y);
  }
`

// White water painted along the flow. `flow` holds metres across, seconds from the top, steepness
// and position between the banks (-1..1). In pools: position from the foot of the fall, -1, edge.
class WaterMaterial extends MeshLambertMaterial {
  readonly wader = new Vector4(1e6, 1e6, 0, 0) // x, z and pace 0..1 of whoever is in the water

  constructor() {
    super({ transparent: true, depthWrite: false, side: DoubleSide })
    this.onBeforeCompile = shader => {
      bindClimate(shader.uniforms)
      shader.uniforms.wader = { value: this.wader }
      shader.vertexShader = 'attribute vec4 flow;\nvarying vec4 vFlow;\nvarying vec2 vSpot;\n' + climateUniforms + torrent
        + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vFlow = flow; vSpot = position.xz;
          // Falling water comes down in surges, so the curtain bulges and thins.
          float surge = torrent(vec2(flow.x * .8, (flow.y - seconds) * 2.1)) - .4;
          transformed += normal * surge * .75 * max(flow.z, 0.) * (1. - flow.w * flow.w);`)
      shader.fragmentShader = 'varying vec4 vFlow;\nvarying vec2 vSpot;\nuniform vec4 wader;\n' + climateUniforms + torrent
        + shader.fragmentShader.replace('#include <color_fragment>', `
        vec2 apart = vSpot - wader.xy;
        float churn = smoothstep(1.5, .1, length(apart) + (torrent(vSpot * 5. + seconds * 3.) - .5) * .8) * wader.z;
        vec3 deep = vec3(.10, .40, .47), white = vec3(.93, .98, 1.);
        if (vFlow.z < 0.) {
          // Rings leave the foot of the fall and die out towards the rim.
          float d = length(vFlow.xy), wobble = torrent(vSpot * 1.7 + seconds * .4);
          float ring = sin(d * 6.5 - seconds * 7. + wobble * 3.);
          float boil = smoothstep(2.1, .3, d + (torrent(vSpot * 3.1 - seconds * 1.9) - .5) * 1.7);
          float lace = smoothstep(.56, .8, torrent(vSpot * 2.3 + vec2(seconds * .35, -seconds * .2))) * .35;
          float foam = max(boil, max(smoothstep(.55, 1., ring) * exp(-d * .42) * .8, lace));
          diffuseColor.rgb = mix(deep, white, clamp(foam + churn, 0., 1.));
          diffuseColor.a = mix(.74, .95, max(foam, churn)) * smoothstep(1., .82, vFlow.w);
        } else {
          float t = vFlow.y - seconds;
          float strands = torrent(vec2(vFlow.x * 3.4 + .3 * sin(t * 1.7), t * 3.1)) * .55
            + torrent(vec2(vFlow.x * 8., t * 5.3 - seconds * 1.1)) * .3 + torrent(vec2(vFlow.x * 1.3 + 9., t * 1.6)) * .15;
          float foam = smoothstep(.36, .64, strands + .1 * vFlow.z);
          diffuseColor.rgb = mix(deep, white, clamp(mix(foam * .26, .42 + .58 * foam, smoothstep(0., .8, vFlow.z)) + churn, 0., 1.));
          float edge = 1. - abs(vFlow.w);
          diffuseColor.a = max(smoothstep(0., .34, edge + (strands - .5) * .6) * mix(.8, .5 + .5 * foam, vFlow.z), churn * step(.05, edge));
          // Thin out in front of whoever rides behind the curtain.
          diffuseColor.a *= 1. - .72 * vFlow.z * smoothstep(3.6, 1.6, length(apart)) * step(.01, wader.z)
            * smoothstep(-.3, .5, length(wader.xy - cameraPosition.xz) - length(vSpot - cameraPosition.xz));
        }
      `)
    }
  }
}

function sheet(points: readonly Flow[]) {
  const positions: number[] = [], flow: number[] = [], indices: number[] = [], across = 8
  points.forEach((p, i) => {
    const before = points[Math.max(0, i - 3)]!, after = points[Math.min(points.length - 1, i + 3)]!
    const slope = (before.y - after.y) / (Math.hypot(before.x - after.x, before.z - after.z) || 1)
    // Wider than its bed over the ground, so the banks draw the water's edge.
    const half = p.half + .5 * (1 - Math.min(1, p.fall * 2)), white = Math.max(p.fall, Math.min(.34, slope * 1.5))
    for (let k = 0; k <= across; k++) {
      const u = k / across * 2 - 1, bulge = .35 * (1 - u * u) * p.fall
      positions.push(p.x + p.ux * u * half - p.uz * bulge, p.y, p.z + p.uz * u * half + p.ux * bulge)
      flow.push(u * half, p.time, white, u)
      if (i && k) {
        const c = i * (across + 1) + k, a = c - across - 1
        indices.push(a - 1, a, c - 1, a, c, c - 1)
      }
    }
  })
  return surface(positions, flow, indices)
}

function surface(positions: number[], flow: number[], indices: number[]) {
  const geometry = new BufferGeometry()
  const uvs: number[] = []
  for (let i = 0; i < positions.length; i += 3) uvs.push(positions[i]! * .25, positions[i + 2]! * .25)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('flow', new Float32BufferAttribute(flow, 4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// A flat ellipse (or circle when rx === rz), wider than the basin: the banks cut its outline.
function pool({ x, z, r, rx = r + 1, rz = r + 1 }: { x: number, z: number, r: number, rx?: number, rz?: number }, level: number, foot: Vector3) {
  const positions = [x, level, z], flow = [x - foot.x, z - foot.z, -1, 0], indices: number[] = [], n = 36
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, px = x + Math.sin(a) * rx, pz = z + Math.cos(a) * rz
    positions.push(px, level, pz)
    flow.push(px - foot.x, pz - foot.z, -1, 1)
    indices.push(0, 1 + i, 1 + (i + 1) % n)
  }
  return surface(positions, flow, indices)
}

// A flat rectangular garden canal filled with gentle animated water.
function rectWater(x: number, z: number, halfW: number, halfL: number, level: number) {
  const positions: number[] = [], flow: number[] = [], indices: number[] = []
  const nx = 6, nz = 24
  for (let j = 0; j <= nz; j++) {
    const v = j / nz, pz = z - halfL + v * halfL * 2
    for (let i = 0; i <= nx; i++) {
      const u = i / nx * 2 - 1, px = x + u * halfW
      positions.push(px, level, pz)
      flow.push(u * halfW, v * 12, 0, u * .75)
      if (i && j) {
        const c = j * (nx + 1) + i, a = c - nx - 1
        indices.push(a - 1, a, c - 1, a, c, c - 1)
      }
    }
  }
  return surface(positions, flow, indices)
}

function puff() {
  const size = 32, bytes = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const d = Math.hypot(i % size - 15.5, Math.floor(i / size) - 15.5) / 15.5
    bytes.set([255, 255, 255, 255 * Math.max(0, 1 - d) ** 1.8], i * 4)
  }
  const map = new DataTexture(bytes, size, size)
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

const chance = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return v - Math.floor(v)
}

export function createWaterfalls() {
  const root = new Group(), water = new WaterMaterial(), map = puff()
  root.name = 'waterfalls'
  const clumps = 46, drops = 34, each = clumps + drops
  const spray = new InstancedMesh(new IcosahedronGeometry(1),
    new MeshLambertMaterial({ color: '#eef9ff', flatShading: true, transparent: true, opacity: .8, depthWrite: false }), each * courses.length)
  spray.frustumCulled = false
  const falls = courses.map((course, k) => {
    const end = landings[k]!, foot = new Vector3(end.x, end.y, end.z), sheets = [new Mesh(sheet(course), water)]
    if (pools[k]) sheets.push(new Mesh(pool(pools[k], basins[k]!.level, foot), water))
    for (const mesh of sheets) mesh.receiveShadow = true
    const clouds = Array.from({ length: k < 2 ? 8 : 4 }, () => new Sprite(new SpriteMaterial({ map, transparent: true, depthWrite: false })))
    root.add(...sheets, ...clouds)
    // Loose water belongs to the last leap of each course, where riders get close.
    return { course, foot, clouds, start: end.lip, end: end.time, across: end }
  })
  root.add(spray)
  // Interactive calm sky-blue water with animated normal + roughness maps for Jardín Botánico and Molinos.
  const waterMaps = createSurfaceMaps('water', 128)
  waterMaps.normalMap.repeat.set(3, 3)
  waterMaps.roughnessMap.repeat.set(3, 3)
  const calmWater = new MeshStandardMaterial({
    color: '#58c7de', roughness: .22, metalness: .1, transparent: true, opacity: .84, side: DoubleSide,
    normalMap: waterMaps.normalMap, normalScale: new Vector2(.32, .32), roughnessMap: waterMaps.roughnessMap,
  })
  calmWater.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float wFresnel = pow(1. - max(dot(normalize(normal), normalize(vViewPosition)), 0.), 3.0);
      outgoingLight = mix(outgoingLight, vec3(.78, .93, .98), wFresnel * .42);
      #include <opaque_fragment>
    `)
  }
  const oasisMesh = new Mesh(pool({ x: canyonOasis.x, z: canyonOasis.z, r: Math.max(canyonOasis.w, canyonOasis.d) + .6 }, canyonOasis.level, new Vector3(canyonOasis.x + 120, canyonOasis.level, canyonOasis.z)), water)
  const botanicMesh = new Mesh(pool({ x: botanicPond.x, z: botanicPond.z, r: 0, rx: botanicPond.w, rz: botanicPond.d }, botanicPond.level + .02, new Vector3(botanicPond.x + 120, botanicPond.level, botanicPond.z)), calmWater)
  const canalMesh = new Mesh(rectWater(tulipCanal.x, tulipCanal.z, tulipCanal.halfW, tulipCanal.halfL, tulipCanal.level + .02), calmWater)
  for (const m of [oasisMesh, botanicMesh, canalMesh]) {
    m.receiveShadow = true
    root.add(m)
  }
  // Shallow crossable woodland brooks in Bosque Misterioso share the same animated water ribbon material.
  for (const brook of forestBrookFlows()) {
    const ribbon = new Mesh(sheet(brook), water)
    ribbon.receiveShadow = true
    root.add(ribbon)
  }
  // Mossy boulders framing each woodland spring so the brooks emerge naturally from the hillside.
  const rockGeo = new IcosahedronGeometry(1, 0)
  const rockMat = new MeshLambertMaterial({ color: '#5b665d', flatShading: true })
  const mossMat = new MeshLambertMaterial({ color: '#3b6841', flatShading: true })
  for (const src of forestBrookSources) {
    const base = height(src), sideX = -src.uz, sideZ = src.ux
    for (const [along, across, r, sy, mossy] of [
      [-.55, 0, .95, .72, false],
      [-.2, -.75, .68, .58, true],
      [-.15, .72, .64, .52, false],
      [.35, -.9, .45, .42, true],
      [.3, .88, .48, .4, false],
    ] as const) {
      const rock = new Mesh(rockGeo, mossy ? mossMat : rockMat)
      const rx = src.x + src.ux * along + sideX * across, rz = src.z + src.uz * along + sideZ * across
      rock.position.set(rx, height({ x: rx, z: rz }) + r * sy * .45 - .12, rz)
      rock.scale.set(r, r * sy, r * .9)
      rock.rotation.set(along * 1.4, across * 2.1, (rx + rz) * .3)
      rock.castShadow = rock.receiveShadow = true
      root.add(rock)
    }
    // Slight dark pool stone right under the spring mouth.
    const bed = new Mesh(rockGeo, rockMat)
    bed.position.set(src.x + src.ux * .15, base - .08, src.z + src.uz * .15)
    bed.scale.set(.7, .18, .7)
    bed.receiveShadow = true
    root.add(bed)
  }
  const matrix = new Matrix4(), at = new Vector3(), scale = new Vector3(), upright = new Quaternion()

  function update(seconds: number, brightness: number) {
    waterMaps.normalMap.offset.set(seconds * .018, seconds * .012)
    falls.forEach(({ course, foot, clouds, start, end, across }, k) => {
      clouds.forEach((sprite, i) => {
        const age = seconds * .3 + i / clouds.length, t = age % 1, luck = chance(Math.floor(age), i), size = 1.3 + 3.8 * t
        sprite.position.set(foot.x + Math.sin(luck * 40) * 1.5 + .5 * Math.sin(seconds * .7 + i) * t, foot.y + .3 + 2.9 * t, foot.z + Math.cos(luck * 40) * 1.5)
        sprite.scale.set(size, size, 1)
        sprite.material.rotation = luck * 6 + t
        sprite.material.opacity = .24 * Math.sin(Math.PI * t) ** .8
        sprite.material.color.setScalar(brightness)
      })
      // Clumps of water that break away from the curtain and fall with it.
      let row = 0
      for (let i = 0; i < clumps; i++) {
        const span = end - start, age = (seconds + i * span / clumps) / span, time = start + age % 1 * span
        const luck = chance(Math.floor(age), i + k * 90)
        while (row < course.length - 2 && course[row + 1]!.time < time) row++
        while (row > 0 && course[row]!.time > time) row--
        const a = course[row]!, b = course[row + 1]!, t = Math.min(1, Math.max(0, (time - a.time) / (b.time - a.time)))
        const side = (luck * 2 - 1) * a.half * .92, ahead = .15 + .4 * chance(i, luck)
        const size = a.fall < .4 ? 0 : (.025 + .05 * chance(luck, i)) * a.fall
        at.set(a.x + (b.x - a.x) * t + a.ux * side - a.uz * ahead, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t + a.uz * side + a.ux * ahead)
        spray.setMatrixAt(k * each + i, matrix.compose(at, upright, scale.set(size, size * 6, size)))
      }
      // Drops thrown up where it lands.
      for (let i = 0; i < drops; i++) {
        const life = .55 + .4 * chance(i, 3), age = seconds / life + chance(i, 7), t = age % 1 * life, n = Math.floor(age)
        const a = chance(n, i) * Math.PI * 2, speed = .5 + 1.9 * chance(i, n), y = 9.81 * life / 2 * t - 9.81 * t * t / 2
        const size = (.025 + .045 * chance(n + 1, i)) * (1 - .5 * t / life)
        at.set(foot.x + Math.sin(a) * (.5 + speed * t) + across.ux * (chance(n, i + 5) - .5) * 1.4 * across.half, foot.y + y, foot.z + Math.cos(a) * (.5 + speed * t) + across.uz * (chance(n, i + 5) - .5) * 1.4 * across.half)
        spray.setMatrixAt(k * each + clumps + i, matrix.compose(at, upright, scale.setScalar(size)))
      }
    })
    spray.instanceMatrix.needsUpdate = true
  }
  update(0, 1)
  return {
    root, update, wader: water.wader,
    under: (p: { x: number, z: number }) => falls.some(({ foot }) => Math.hypot(p.x - foot.x, p.z - foot.z) < 1.3),
  }
}
