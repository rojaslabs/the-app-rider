import type { Point, Terrain } from '../core/contracts'

// One static height sample per texel. Illuminate from the northwest and
// trace two-metre contour crossings, skipping flat plateaus.
const size = 128
export function reliefPixels(terrain: Pick<Terrain, 'height'>, center: Point, span: number) {
  const step = span / size
  const pixels = new Uint8ClampedArray(size * size * 4)
  const row = new Float64Array(size)
  for (let y = 0; y < size; y++) {
    let west = 0
    for (let x = 0; x < size; x++) {
      const h = terrain.height({
        x: center.x + (x + .5 - size / 2) * step,
        z: center.z + (y + .5 - size / 2) * step,
      })
      const north = y ? row[x]! : h
      if (!x) west = h
      const contour = Math.floor(h / 2) !== Math.floor(north / 2) || Math.floor(h / 2) !== Math.floor(west / 2)
      const light = Math.max(-32, Math.min(32, (2 * h - north - west) * 98 / step))
      const tint = light - (contour ? 23 : 0)
      const i = (y * size + x) * 4
      pixels[i] = 162 + Math.max(-20, Math.min(54, h * 6)) + tint
      pixels[i+1] = 204 + tint
      pixels[i+2] = 147 + tint
      pixels[i+3] = 255
      row[x] = west = h
    }
  }
  return pixels
}

export function relief(terrain: Terrain, center: Point, span: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.putImageData(new ImageData(reliefPixels(terrain, center, span), size), 0, 0)
  return `<image width="200" height="200" href="${canvas.toDataURL()}"/>`
}
