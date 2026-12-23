import {
  BufferGeometry, DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter,
  Mesh, MeshLambertMaterial, SRGBColorSpace,
} from 'three'
import { obstacles } from './layout'
import { vertexHeight } from './relief'

const span = 128, scale = 12, size = span * scale
const left = -42, north = -42

// Bake gravel, wheel wear, grass and soft contact shading into one mipmapped map.
// No separate ribbons: both road surfaces share every triangle with the ground.
function groundMap() {
  const pixels = new Uint8Array(size * size * 4)
  for (let row = 0; row < size; row++) {
    const z = north + (row + .5) / scale
    const dz = Math.abs(z - 8) - 32
    const ripple = Math.sin(z * 1.73) * .09 + Math.sin(z * .6) * .08
    for (let col = 0; col < size; col++) {
      const x = left + (col + .5) / scale
      const dx = Math.abs(x - 22) - 22
      const road = dx > 0 && dz > 0 ? Math.sqrt(dx * dx + dz * dz) : Math.abs(Math.max(dx, dz))
      const trail = x >= 0 && x <= 24 && z <= 6 && z >= -24 ? Math.abs(5 * x + 4 * z - 24) / Math.sqrt(41) : 100
      const i = (row * size + col) * 4
      const hash = Math.imul(col, 73856093) ^ Math.imul(row, 19349663)
      const grain = ((Math.imul(hash ^ (hash >>> 16), 1597334677) >>> 24) / 255 - .5)
      const variation = Math.sin(x * .58 + z * .3) * 5 + Math.sin(x * 1.28 - z * .96) * 3
      const edge = grain * .23 + ripple + variation * .015
      let r = 133, g = 159, b = 86
      let tone = variation * 1.5 + grain * 26
      if (road < 5.36 + edge) {
        r = 175; g = 154; b = 129
        const rut = Math.abs(Math.abs(road - 2.24 + ripple) - .79)
        tone = grain * 21 + variation * .6 + Math.max(0, 1 - rut * 2) * 18
        if (road > 4.75 + edge) tone -= 16
        if (road > 4.15 && grain > .35) tone += 23
      } else if (trail < 2.51 + edge || (Math.abs(z - 8 + ripple) < 1.35 + edge && x > 0 && x < 12)) {
        r = 194; g = 151; b = 97
        tone += trail < .64 ? 10 : -3
        if (x > 8 && z > 6) {
          const fade = (12 - x) / 4
          r = 133 + 61 * fade; g = 159 - 8 * fade; b = 86 + 11 * fade
        }
      } else if (z < -29.6 + edge) {
        r = 174; g = 153; b = 117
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
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

export function groundMesh() {
  const geometry = new BufferGeometry()
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const xs = [-126, -108, -90, -72, -54, ...Array.from({ length: 129 }, (_, i) => left + i), 100, 120, 140, 160]
  const zs = [...Array.from({ length: 125 }, (_, i) => north + i), 96, 112, 128, 144, 160]
  for (const z of zs) for (const x of xs) {
    const i = positions.length / 3
    positions.push(x, vertexHeight(x, z), z)
    uv.push((x - left) / span, (z - north) / span)
    if (x !== xs[0] && z !== zs[0]) {
      const above = i - xs.length
      indices.push(above - 1, i - 1, above, i - 1, i, above)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, new MeshLambertMaterial({ map: groundMap() }))
  mesh.receiveShadow = true
  return mesh
}
