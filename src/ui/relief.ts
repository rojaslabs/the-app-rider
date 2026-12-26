import type { Point } from '../core/contracts'

type Colour = readonly [r: number, g: number, b: number]
// The lie of the land: how high it is and, optionally, what colour it has on a map (0..255).
export type Land = { height(p: Point): number, tint?(p: Point): Colour }

// One height sample per texel, a row at a time. Warm NW sunlight, cool SE shadows,
// crisp cliff shading, and two-tier topographic contour lines (minor + major).
function* shade({ height, tint = () => [162, 204, 147] }: Land, center: Point, span: number, size: number, contour: number, pixels: Uint8ClampedArray) {
  const step = span / size
  const row = new Float64Array(size)
  const major = contour * 3
  for (let y = 0; y < size; y++) {
    let west = 0
    for (let x = 0; x < size; x++) {
      const p = { x: center.x + (x + .5 - size / 2) * step, z: center.z + (y + .5 - size / 2) * step }
      const h = height(p)
      const north = y ? row[x]! : h
      if (!x) west = h
      const slope = (2 * h - north - west) / step
      const minorLine = h > 1.5 && (Math.floor(h / contour) !== Math.floor(north / contour) || Math.floor(h / contour) !== Math.floor(west / contour))
      const majorLine = h > 1.5 && (Math.floor(h / major) !== Math.floor(north / major) || Math.floor(h / major) !== Math.floor(west / major))
      const light = Math.max(-36, Math.min(36, slope * 72))
      const cliff = Math.min(1, Math.max(0, (Math.abs(slope) - .6) * .65))
      let [r, g, b] = tint(p)
      // Clean vector-atlas hypsometric lift + crisp NW hillshade.
      const band = Math.min(4, Math.floor(Math.max(0, h) / 28)) * 3.5
      r += band * .45; g += band * .35; b -= band * .2
      if (light >= 0) {
        r += light * 1.04
        g += light * .96
        b += light * .7
      } else {
        r += light * .98
        g += light * .88
        b += light * .62
      }
      // Subtle rocky darkening on steep cliff faces.
      if (cliff > 0) {
        r = r * (1 - cliff * .2) + 96 * cliff * .2
        g = g * (1 - cliff * .2) + 96 * cliff * .2
        b = b * (1 - cliff * .2) + 92 * cliff * .2
      }
      // Crisp subtle elevation contour lines.
      if (majorLine) {
        r = r * .74 + 46 * .26
        g = g * .74 + 68 * .26
        b = b * .74 + 54 * .26
      } else if (minorLine) {
        r = r * .88 + 56 * .12
        g = g * .88 + 78 * .12
        b = b * .88 + 64 * .12
      }
      const i = (y * size + x) * 4
      pixels[i] = Math.max(0, Math.min(255, r))
      pixels[i + 1] = Math.max(0, Math.min(255, g))
      pixels[i + 2] = Math.max(0, Math.min(255, b))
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

// Paints a quick 128x128 preview immediately so the map always opens with relief,
// then refines to crisp 512x512 in small background slices.
export function createRelief(land: Land, center: Point, span: number, size = 512) {
  let previewHref = ''
  if (typeof document !== 'undefined') {
    const quick = new Uint8ClampedArray(128 * 128 * 4)
    const fast = shade(land, center, span, 128, 10, quick)
    while (!fast.next().done) { /* ~2 ms initial relief preview */ }
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d')
    if (ctx) {
      ctx.putImageData(new ImageData(quick, 128), 0, 0)
      previewHref = c.toDataURL('image/png')
    }
  }
  const pixels = new Uint8ClampedArray(size * size * 4)
  let job: Generator<void> | undefined = shade(land, center, span, size, 10, pixels)
  return {
    svg: `<image class="relief" width="200" height="200"${previewHref ? ` href="${previewHref}"` : ''}/>`,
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
