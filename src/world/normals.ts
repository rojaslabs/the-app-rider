import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, UnsignedByteType } from 'three'

// Deterministic tileable value noise (wraps cleanly at `period`).
function hash(x: number, y: number, seed: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

function tileNoise(u: number, v: number, period: number, seed: number) {
  const x = u * period, y = v * period
  const ix = Math.floor(x), iy = Math.floor(y)
  const fx = x - ix, fy = y - iy
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
  const x0 = ((ix % period) + period) % period, x1 = (x0 + 1) % period
  const y0 = ((iy % period) + period) % period, y1 = (y0 + 1) % period
  const a = hash(x0, y0, seed), b = hash(x1, y0, seed)
  const c = hash(x0, y1, seed), d = hash(x1, y1, seed)
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy
}

function fbm(u: number, v: number, base: number, seed: number) {
  return .55 * tileNoise(u, v, base, seed)
    + .3 * tileNoise(u, v, base * 2, seed + 13)
    + .15 * tileNoise(u, v, base * 4, seed + 29)
}

export type SurfaceKind = 'masonry' | 'water' | 'stone'

// Generates a paired tileable tangent-space normalMap and roughnessMap in memory (0 extra network bytes).
export function createSurfaceMaps(kind: SurfaceKind, size = 128) {
  const height = new Float32Array(size * size)
  const rough = new Uint8Array(size * size * 4)

  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      let h: number
      let r: number
      if (kind === 'masonry') {
        const rows = 8, cols = 4
        const gy = v * rows
        const row = Math.floor(gy)
        const gx = u * cols + (row % 2) * .5
        const fy = gy - row, fx = gx - Math.floor(gx)
        const mortarX = Math.min(fx, 1 - fx) < .055
        const mortarY = Math.min(fy, 1 - fy) < .09
        const grain = fbm(u, v, 16, 3)
        const blockTone = hash(Math.floor(gx) % cols, row % rows, 9)
        h = mortarX || mortarY ? .15 + grain * .12 : .65 + blockTone * .18 + grain * .17
        r = mortarX || mortarY ? .96 : .76 + (1 - blockTone) * .12 + grain * .06
      } else if (kind === 'water') {
        const w1 = Math.sin((u * 3 + v * 2) * Math.PI * 2) * .25
        const w2 = Math.cos((u * 2 - v * 4) * Math.PI * 2) * .2
        const n = fbm(u, v, 6, 41)
        h = .5 + w1 * .45 + w2 * .35 + (n - .5) * .45
        r = .14 + n * .12
      } else {
        const n = fbm(u, v, 8, 71)
        const fine = tileNoise(u, v, 32, 97)
        h = n * .72 + fine * .28
        r = .78 + (1 - n) * .18
      }
      const idx = y * size + x
      height[idx] = h
      const rv = Math.max(0, Math.min(255, Math.round(r * 255)))
      rough[idx * 4] = rough[idx * 4 + 1] = rough[idx * 4 + 2] = rv
      rough[idx * 4 + 3] = 255
    }
  }

  const normalData = new Uint8Array(size * size * 4)
  const strength = kind === 'water' ? 1.8 : kind === 'masonry' ? 3.2 : 2.2
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size, yp = (y + 1) % size
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size, xp = (x + 1) % size
      const dx = (height[y * size + xp]! - height[y * size + xm]!) * strength
      const dy = (height[yp * size + x]! - height[ym * size + x]!) * strength
      const inv = 1 / Math.hypot(dx, dy, 1)
      const idx = (y * size + x) * 4
      normalData[idx] = Math.round((-dx * inv * .5 + .5) * 255)
      normalData[idx + 1] = Math.round((-dy * inv * .5 + .5) * 255)
      normalData[idx + 2] = Math.round((inv * .5 + .5) * 255)
      normalData[idx + 3] = 255
    }
  }

  const configure = (data: Uint8Array) => {
    const tex = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType)
    tex.wrapS = tex.wrapT = RepeatWrapping
    tex.minFilter = LinearMipmapLinearFilter
    tex.magFilter = LinearFilter
    tex.generateMipmaps = true
    tex.needsUpdate = true
    return tex
  }

  return { normalMap: configure(normalData), roughnessMap: configure(rough) }
}
