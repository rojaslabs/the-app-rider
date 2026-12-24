import {
  BufferGeometry, DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter,
  Mesh, SRGBColorSpace,
} from 'three'
import { StreetMaterial } from './materials'
import { obstacles } from './layout'
import { pavementGeometry } from './pavement'
import { Box3, Group, Sphere, Vector3 } from 'three'
import { fields } from './fields'
import { natural } from './landform'
import { crossings, groundHeight, pebbles, vertexHeight } from './relief'

const span = 128, scale = 16, size = span * scale
const left = -42, north = -42

// Painted coverage with a one texel soft edge.
const cover = (distance: number) => Math.min(1, Math.max(0, distance * scale + .5))

// Bake asphalt, lane paint, pavements, gravel, grass and soft contact shading into one
// mipmapped map. No separate ribbons: every surface shares triangles with the ground.
function groundMap() {
  const pixels = new Uint8ClampedArray(size * size * 4)
  // Slow waves across the whole map, split by the sum of angles into one table per axis.
  const waves = (kx: number, kz: number) => {
    const table = (k: number, from: number) => Array.from({ length: size }, (_, i) => k * (from + (i + .5) / scale))
    const a = table(kx, left), b = table(kz, north)
    return [a.map(Math.sin), a.map(Math.cos), b.map(Math.sin), b.map(Math.cos)] as const
  }
  const [s1, c1, s2, c2] = waves(.58, .3), [s3, c3, s4, c4] = waves(1.28, -.96)
  let r = 0, g = 0, b = 0
  const paint = (cr: number, cg: number, cb: number, amount: number) => {
    r += (cr - r) * amount; g += (cg - g) * amount; b += (cb - b) * amount
  }
  for (let row = 0; row < size; row++) {
    const z = north + (row + .5) / scale
    const dz = Math.abs(z - 8) - 32
    for (let col = 0; col < size; col++) {
      const x = left + (col + .5) / scale
      const dx = Math.abs(x - 22) - 22
      const road = dx > 0 && dz > 0 ? Math.sqrt(dx * dx + dz * dz) : Math.abs(Math.max(dx, dz))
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
        const joint = Math.abs(dx > dz ? z : x) % 1.6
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
    for (let row = Math.max(0, Math.floor((z - d - reach - north) * scale)); row < Math.min(size, (z + d + reach - north) * scale); row++) {
      for (let col = Math.max(0, Math.floor((x - w - reach - left) * scale)); col < Math.min(size, (x + w + reach - left) * scale); col++) {
        const distance = Math.hypot(Math.max(0, Math.abs(left + col / scale - x) - w),
          Math.max(0, Math.abs(north + row / scale - z) - d))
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

// Linear colour of the land outside the painted town: meadow, forest floor, crops and beach.
export function biome(x: number, z: number) {
  const color: [number, number, number] = [.33, .455, .093]
  const mix = (r: number, g: number, b: number, amount: number) => {
    const t = Math.max(0, Math.min(1, amount))
    color[0] += (r - color[0]) * t; color[1] += (g - color[1]) * t; color[2] += (b - color[2]) * t
  }
  const wave = Math.sin(x * .11) * 3 + Math.sin(z * .17) * 2
  mix(.40, .43, .075, .5 + .5 * Math.sin(x * .05 + Math.sin(z * .041) * 2))
  mix(.13, .2, .062, (-40 - x + wave) / 9 * Math.min(1, (56 - z) / 12))
  for (const f of fields) mix(f.soil[0], f.soil[1], f.soil[2], Math.min(1, 1.5 - Math.max(Math.abs(x - f.x) / f.w, Math.abs(z - f.z) / f.d) * 1) * 4 - 2)
  mix(.42, .4, .28, (natural(x, z) - 40) / 40)
  // Bare rock wherever grass could not hold on.
  const slope = Math.hypot(groundHeight({ x: x + .7, z }) - groundHeight({ x: x - .7, z }), groundHeight({ x, z: z + .7 }) - groundHeight({ x, z: z - .7 })) / 1.4
  mix(.44, .315, .19, (slope - .75) / .45)
  mix(.55, .43, .23, (-25.6 - z + wave * .2) / 1.6)
  return color
}

export function groundMesh() {
  const geometry = new BufferGeometry()
  const positions: number[] = [], uv: number[] = []
  // Squares grouped in blocks, so whatever is out of view is never drawn.
  const blocks = new Map<string, number[]>()
  // One-metre squares wherever anyone can ride, coarser towards the horizon.
  const xs = [-330, -290, -255, -225, -200, -186, -174, -164, -155, -147, -140, -134, -129, -125, -121, -118, ...Array.from({ length: 258 }, (_, i) => -115 + i), 149, 162, 184, 216, 260, 314, 375]
  const zs = [...Array.from({ length: 183 }, (_, i) => north + i), 143, 146, 150, 155, 161, 168, 176, 185, 196, 210, 230, 258, 312, 370]
  const biomes: number[] = [], banks: number[] = []
  for (const z of zs) for (const x of xs) {
    const i = positions.length / 3
    positions.push(x, vertexHeight(x, z), z)
    uv.push((x - left) / span, (z - north) / span)
    biomes.push(...biome(x, z))
    banks.push(pebbles({ x, z }))
    if (x !== xs[0] && z !== zs[0]) {
      const above = i - xs.length
      const key = Math.floor((x - .5) / 48) + ':' + Math.floor((z - .5) / 48)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(above - 1, i - 1, above, i - 1, i, above)
    }
  }
  geometry.setIndex([...blocks.values()].flat())
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('biome', new Float32BufferAttribute(biomes, 3))
  geometry.setAttribute('bank', new Float32BufferAttribute(banks, 1))
  geometry.computeVertexNormals()
  const material = new StreetMaterial(groundMap()), ground = new Group()
  for (const indices of blocks.values()) {
    const part = new BufferGeometry()
    for (const [name, attribute] of Object.entries(geometry.attributes)) part.setAttribute(name, attribute)
    part.setIndex(indices)
    // The buffers are shared: measure only the corners this block uses.
    part.boundingBox = new Box3()
    const corner = new Vector3()
    for (const i of indices) part.boundingBox.expandByPoint(corner.fromBufferAttribute(geometry.attributes.position!, i))
    part.boundingSphere = part.boundingBox.getBoundingSphere(new Sphere())
    const block = new Mesh(part, material)
    block.receiveShadow = true
    ground.add(block)
  }
  const pavement = new Mesh(pavementGeometry(({ x, z }) => [(x - left) / span, (z - north) / span]), material)
  pavement.receiveShadow = true
  ground.add(pavement)
  return ground
}
