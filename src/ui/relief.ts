import type { Point } from '../core/contracts'

type Colour = readonly [r: number, g: number, b: number]
// The lie of the land: how high it is and, optionally, what colour it has on a map (0..255).
export type Land = { height(p: Point): number, tint?(p: Point): Colour }

// One height sample per texel, a row at a time. Light comes from the northwest, and contour lines
// follow every `contour` metres, except across flat plateaus.
function* shade({ height, tint = () => [162, 204, 147] }: Land, center: Point, span: number, size: number, contour: number, pixels: Uint8ClampedArray) {
  const step = span / size
  const row = new Float64Array(size)
  for (let y = 0; y < size; y++) {
    let west = 0
    for (let x = 0; x < size; x++) {
      const p = { x: center.x + (x + .5 - size / 2) * step, z: center.z + (y + .5 - size / 2) * step }
      const h = height(p)
      const north = y ? row[x]! : h
      if (!x) west = h
      const line = Math.floor(h / contour) !== Math.floor(north / contour) || Math.floor(h / contour) !== Math.floor(west / contour)
      const light = Math.max(-32, Math.min(32, (2 * h - north - west) * 64 / step)) - (line ? 16 : 0)
      const [r, g, b] = tint(p), i = (y * size + x) * 4
      pixels[i] = r + light
      pixels[i + 1] = g + light
      pixels[i + 2] = b + light
      pixels[i + 3] = 255
      row[x] = west = h
    }
    yield
  }
}

export function reliefPixels(land: Land, center: Point, span: number, size = 128) {
  const pixels = new Uint8ClampedArray(size * size * 4)
  const job = shade(land, center, span, size, 2, pixels)
  while (!job.next().done) { /* All rows at once. */ }
  return pixels
}

// A picture of the hills that is painted little by little while the game runs, and handed over once.
export function createRelief(land: Land, center: Point, span: number, size = 512) {
  const pixels = new Uint8ClampedArray(size * size * 4)
  let job: Generator<void> | undefined = shade(land, center, span, size, 10, pixels)
  return {
    svg: '<image class="relief" width="200" height="200"/>',
    refine(budget: number, done: (picture: string) => void) {
      if (!job) return
      const until = performance.now() + budget
      while (performance.now() < until) if (job.next().done) {
        job = undefined
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = size
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return
        ctx.putImageData(new ImageData(pixels, size), 0, 0)
        // Compressed in the background: doing it here would hold up a frame.
        canvas.toBlob(blob => { if (blob) done(URL.createObjectURL(blob)) })
        return
      }
    },
  }
}
