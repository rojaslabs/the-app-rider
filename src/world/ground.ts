import {
  BufferAttribute, BufferGeometry, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, SRGBColorSpace,
} from 'three'
import { block } from './block'
import { beachSand, coast, island, shoreline } from '../data/island'
import { StreetMaterial } from './materials'
import { obstacles } from './layout'
import { pavementGeometry } from './pavement'
import { fieldsNear } from './fields'
import { beyond, floorAt, lagoonAt, woodland } from './country'
import { natural } from './landform'
import { patches } from './growth'
import { plot } from './plot'
import { roadAt } from './roads'
import { crossings, groundHeight, pebbles, vertexHeight } from './relief'

const span = 128, scale = 16, size = span * scale
const left = -42, north0 = -42

// Painted coverage with a one texel soft edge.
const cover = (distance: number) => Math.min(1, Math.max(0, distance * scale + .5))

// Bake asphalt, lane paint, pavements, gravel, grass and soft contact shading into one
// mipmapped map. No separate ribbons: every surface shares triangles with the ground.
function groundMap() {
  const pixels = new Uint8ClampedArray(size * size * 4)
  // Slow waves across the whole map, split by the sum of angles into one table per axis.
  const waves = (kx: number, kz: number) => {
    const table = (k: number, from: number) => Array.from({ length: size }, (_, i) => k * (from + (i + .5) / scale))
    const a = table(kx, left), b = table(kz, north0)
    return [a.map(Math.sin), a.map(Math.cos), b.map(Math.sin), b.map(Math.cos)] as const
  }
  const [s1, c1, s2, c2] = waves(.58, .3), [s3, c3, s4, c4] = waves(1.28, -.96)
  let r = 0, g = 0, b = 0
  const paint = (cr: number, cg: number, cb: number, amount: number) => {
    r += (cr - r) * amount; g += (cg - g) * amount; b += (cb - b) * amount
  }
  for (let row = 0; row < size; row++) {
    const z = north0 + (row + .5) / scale
    const dz = Math.abs(z - block.z) - block.d
    for (let col = 0; col < size; col++) {
      const x = left + (col + .5) / scale
      const dx = Math.abs(x - block.x) - block.w, bend = dx > -block.r && dz > -block.r
      const road = Math.abs((bend ? Math.sqrt((dx + block.r) ** 2 + (dz + block.r) ** 2) : Math.max(dx, dz) + block.r) - block.r)
      const trail = x >= 0 && x <= 24 && z <= 6 && z >= -24 ? Math.abs(5 * x + 4 * z - 24) / Math.sqrt(41) : 100
      const i = (row * size + col) * 4
      const hash = Math.imul(col, 73856093) ^ Math.imul(row, 19349663)
      const grain = ((Math.imul(hash ^ (hash >>> 16), 1597334677) >>> 24) / 255 - .5)
      const variation = (s1[col]! * c2[row]! + c1[col]! * s2[row]!) * 5 + (s3[col]! * c4[row]! + c3[col]! * s4[row]!) * 3
      r = 153; g = 179; b = 83
      let tone = Math.round(variation / 5) * 6 + grain * 3
      if (road < 5) {
        r = 82; g = 91; b = 107
        const wheel = Math.max(0, 1 - Math.abs(Math.abs(road - 2.3) - .8) * 2)
        tone = grain * 2 + variation * .28 - wheel * 6
        // Wandering tar seams and hairline cracks.
        const seam = Math.abs(road - 3.3 - .22 * Math.sin((x + z) * .7) - .07 * Math.sin((x - z) * 3.1))
        if (seam < .035 && Math.sin(x * .23 + z * .19) > .1) tone -= 9
        if (road > 4.65) tone -= 9
        paint(255, 195, 84, Math.max(cover(.06 - Math.abs(road - .13)), 0) * (.93 + grain * .12))
        paint(214, 214, 204, cover(.055 - Math.abs(road - 4.45)) * .8)
        for (const [cx, cz, vertical] of crossings) {
          const along = vertical ? z - cz : x - cx, across = vertical ? x - cx : z - cz
          if (Math.abs(along) > 1.9 || Math.abs(across) > 4.6) continue
          paint(82, 91, 107, cover(1.7 - Math.abs(along)))
          const stripe = Math.abs((((across + 10) % 1.1) + 1.1) % 1.1 - .55)
          paint(226, 224, 212, cover(.29 - stripe) * cover(1.3 - Math.abs(along)) * (.92 + grain * .2))
        }
      } else if (trail < 2.5 + grain * .25) {
        r = 190; g = 151; b = 102
        tone = grain * 8 + variation
      } else if (road < 6.9 && z > -29) {
        r = 208; g = 196; b = 173
        tone = grain * 9 + variation * .5
        if (road < 5.2) tone += 24
        const joint = bend ? Math.atan2(dx + block.r, dz + block.r) * 13.4 % 1.6 : Math.abs(dx > dz ? z : x) % 1.6
        if (joint < .065 || Math.abs(road - 6.85) < .05) tone -= 30
      } else if (Math.abs(z - 8) < 1.35 + grain * .3 && x > 0 && x < 12) {
        const fade = Math.max(0, Math.min(1, (12 - x) / 4))
        paint(190, 151, 102, fade)
      } else if (z < -29.6 + grain * .2) {
        r = 174; g = 156; b = 122
      }
      pixels[i] = r + tone
      pixels[i + 1] = g + tone
      pixels[i + 2] = b + tone
      pixels[i + 3] = 255
    }
  }
  for (const { x, z, w, d, r } of obstacles) {
    const reach = r + .95
    for (let row = Math.max(0, Math.floor((z - d - reach - north0) * scale)); row < Math.min(size, (z + d + reach - north0) * scale); row++) {
      for (let col = Math.max(0, Math.floor((x - w - reach - left) * scale)); col < Math.min(size, (x + w + reach - left) * scale); col++) {
        const distance = Math.hypot(Math.max(0, Math.abs(left + col / scale - x) - w),
          Math.max(0, Math.abs(north0 + row / scale - z) - d))
        const shade = 1 - .48 * Math.max(0, 1 - distance / reach) ** 2
        const i = (row * size + col) * 4
        for (let k = i; k < i + 3; k++) pixels[k] = pixels[k]! * shade
      }
    }
  }
  const map = new DataTexture(pixels, size, size)
  map.colorSpace = SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}

const steepness = (x: number, z: number) => Math.hypot(groundHeight({ x: x + .7, z }) - groundHeight({ x: x - .7, z }), groundHeight({ x, z: z + .7 }) - groundHeight({ x, z: z - .7 })) / 1.4

// Linear colour of the land outside the painted town: meadow, forest floor, crops and beach.
// `slope` spares four samples to whoever already knows it.
export function biome(x: number, z: number, slope = steepness(x, z), y = natural(x, z)) {
  const color: [number, number, number] = [.33, .455, .093]
  const mix = (r: number, g: number, b: number, amount: number) => {
    const t = Math.max(0, Math.min(1, amount))
    color[0] += (r - color[0]) * t; color[1] += (g - color[1]) * t; color[2] += (b - color[2]) * t
  }
  const wave = Math.sin(x * .11) * 3 + Math.sin(z * .17) * 2
  if (z < -100) {
    mix(.48, .56, .16, .42 + .09 * wave)
    const sand = Math.max(Math.min(1, (2.15 - y) * 2), beachSand(x, z))
    mix(.82, .63, .32, sand)
    mix(.56, .42, .21, sand * Math.max(0, Math.min(1, (.22 - y) * 1.4)))
    return color
  }
  mix(.40, .43, .075, .5 + .5 * Math.sin(x * .05 + Math.sin(z * .041) * 2))
  const far = z < -29 ? 0 : beyond(x, z)
  if (far < 1) mix(.13, .2, .062, Math.max(0, -40 - x + wave) / 9 * Math.max(0, Math.min(1, (56 - z) / 12)) * (1 - far))
  // Needles under the forest, drier pastures between the groves.
  if (far) {
    const wild = woodland(x, z)
    mix(.45, .43, .13, far * .7 * patches(x, z, 70, 21) * (1 - wild))
    mix(.13, .2, .062, far * (patches(x, z, 27, 1) * 1.5 + wild - 1.15) * 1.6)
  }
  for (const f of fieldsNear(x, z)) mix(f.soil[0], f.soil[1], f.soil[2], Math.min(1, 1.5 - Math.max(Math.abs(x - f.x) / f.w, Math.abs(z - f.z) / f.d) * 1) * 4 - 2)
  mix(.42, .4, .28, (y - 40) / 40)
  // Bare rock wherever grass could not hold on, and alpine snow high on Pico del Águila.
  mix(.44, .315, .19, (slope - .75) / .45)
  mix(.86, .9, .95, Math.max(0, (y - 102 + wave * 1.4) / 22) * (1 - Math.max(0, (slope - .85) / .5)))
  mix(.55, .43, .23, (-25.6 - z + wave * .2) / 1.6)
  const floor = floorAt(x, z)
  if (floor) mix(floor.tint[0]!, floor.tint[1]!, floor.tint[2]!, floor.amount)
  return color
}

// One material for all the land, with the painted town in its texture.
let soil: StreetMaterial | undefined
export const paint = () => soil ??= new StreetMaterial(groundMap())

// A square of land as triangles `step` metres wide. It works row by row, so whoever builds it can
// stop between rows and go on in the next frame. Coarse squares hang a skirt over their edges, which
// hides the seams, and pass a little below the roads.
export function* patch(west: number, north: number, size: number, step: number, level: (x: number, z: number) => number = vertexHeight) {
  const fine = step === 1, n = size / step, wide = n + 3
  const heights = new Float32Array(wide * wide)
  for (let j = 0; j < wide; j++) {
    const z = north + (j - 1) * step
    for (let i = 0; i < wide; i++) {
      const x = west + (i - 1) * step
      heights[j * wide + i] = level(x, z) - (fine || !roadAt({ x, z }, 5) ? 0 : .55)
    }
    yield
  }
  const skirt = fine ? 0 : 1, m = n + 1 + 2 * skirt, count = m * m
  const positions = new Float32Array(count * 3), uv = new Float32Array(count * 2), biomes = new Float32Array(count * 3)
  const banks = new Float32Array(count), normals = new Float32Array(count * 3)
  for (let b = 0; b < m; b++) {
    const j = Math.max(0, Math.min(n, b - skirt)), z = north + j * step
    for (let a = 0; a < m; a++) {
      const i = Math.max(0, Math.min(n, a - skirt)), x = west + i * step, at = (j + 1) * wide + i + 1, k = b * m + a
      const dx = (heights[at + 1]! - heights[at - 1]!) / (2 * step), dz = (heights[at + wide]! - heights[at - wide]!) / (2 * step)
      const hem = skirt && (a === 0 || b === 0 || a === m - 1 || b === m - 1) ? 1.2 + .6 * step : 0, y = heights[at]!, l = Math.hypot(dx, 1, dz)
      positions.set([x, y - hem, z], k * 3)
      normals.set([-dx / l, 1 / l, -dz / l], k * 3)
      uv.set([(x - left) / span, (z - north0) / span], k * 2)
      biomes.set(biome(x, z, Math.hypot(dx, dz), y), k * 3)
      const shore = lagoonAt(x, z)
      banks[k] = fine ? Math.max(pebbles({ x, z }), 1 - Math.abs(shore - .98) / .16) : Math.max(0, 1 - Math.abs(shore - .98) / .16)
    }
    yield
  }
  const index: number[] = []
  for (let b = 1; b < m; b++) for (let a = 1; a < m; a++) {
    const i = b * m + a, above = i - m
    index.push(above - 1, i - 1, above, i - 1, i, above)
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(index)
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new BufferAttribute(uv, 2))
  geometry.setAttribute('biome', new BufferAttribute(biomes, 3))
  geometry.setAttribute('bank', new BufferAttribute(banks, 1))
  const mesh = new Mesh(geometry, paint())
  mesh.receiveShadow = true
  return mesh
}

// Runs a job that could be spread over many frames all at once.
export function finish<T>(job: Generator<void, T>): T {
  for (;;) {
    const { done, value } = job.next()
    if (done) return value
  }
}

// Concentrate triangles at the beach. The flat town needs just a fan under the blocks.
function islandMesh() {
  const geometry = new BufferGeometry(), n = shoreline.length
  const points: number[] = [island.x, island.level, island.z], colors = [...biome(island.x, island.z, 0)], faces: number[] = []
  for (const inset of [96, 88, 80, 70, 58, 46, 34, 24, 16, 11.8, 8, 4, 0, -5, -12, -18]) for (let i = 0; i < n; i++) {
    const { x, z } = coast(i * Math.PI * 2 / n, inset), y = natural(x, z)
    const a = points.length / 3, b = i === n - 1 ? a + 1 - n : a + 1
    points.push(x, y, z)
    colors.push(...biome(x, z, 0, y))
    if (a <= n) faces.push(0, b, a)
    else faces.push(a - n, b, a, a - n, b - n, b)
  }
  geometry.setIndex(faces)
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3))
  geometry.setAttribute('biome', new BufferAttribute(new Float32Array(colors), 3))
  geometry.setAttribute('bank', new BufferAttribute(new Float32Array(points.length / 3), 1))
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(points.length / 3 * 2), 2))
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, paint())
  mesh.receiveShadow = true
  return mesh
}

export function groundMesh() {
  const ground = new Group(), { west, north, size, columns, rows } = plot
  ground.add(islandMesh())
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) ground.add(finish(patch(west + i * size, north + j * size, size, 1)))
  const pavement = new Mesh(pavementGeometry(({ x, z }) => [(x - left) / span, (z - north0) / span]), paint())
  pavement.receiveShadow = true
  ground.add(pavement)
  return ground
}
