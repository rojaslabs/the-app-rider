import type { Page } from '../../core/shapes/loft'

type Brush = CanvasRenderingContext2D
const parts = (color: string) => { const n = parseInt(color.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] as const }
// Darker or lighter, and part of the way towards another colour.
export function shade(color: string, by: number, towards?: string, share = .3) {
  const other = towards ? parts(towards) : undefined
  return `#${parts(color).map((v, i) => Math.max(0, Math.min(255, Math.round((other ? v + (other[i]! - v) * share : v) * by))).toString(16).padStart(2, '0')).join('')}`
}

// Drawing on a piece of cloth laid flat: across by angle (0 is the front, positive to the person's left)
// and down by height in metres.
export function tailor(brush: Brush, wide: number, tall: number, high: number, low: number) {
  const X = (angle: number) => 1 + (angle / Math.PI + 1) / 2 * (wide - 2), Y = (y: number) => 1 + (high - y) / (high - low) * (tall - 2)
  const line = (points: readonly (readonly [angle: number, y: number])[], color: string, width = 1.5, alpha = 1, dash?: number[]) => {
    brush.beginPath()
    points.forEach(([a, y], i) => brush[i ? 'lineTo' : 'moveTo'](X(a), Y(y)))
    brush.globalAlpha = alpha
    brush.strokeStyle = color
    brush.lineWidth = width
    brush.setLineDash(dash ?? [])
    brush.stroke()
    brush.setLineDash([])
    brush.globalAlpha = 1
  }
  const patch = (points: readonly (readonly [angle: number, y: number])[], color: string, alpha = 1) => {
    brush.beginPath()
    points.forEach(([a, y], i) => brush[i ? 'lineTo' : 'moveTo'](X(a), Y(y)))
    brush.closePath()
    brush.globalAlpha = alpha
    brush.fillStyle = color
    brush.fill()
    brush.globalAlpha = 1
  }
  const band = (from: number, to: number, color: string, alpha = 1) => { brush.globalAlpha = alpha; brush.fillStyle = color; brush.fillRect(0, Y(from), wide, Y(to) - Y(from)); brush.globalAlpha = 1 }
  // A shadow that fades from one height to the other.
  const fade = (from: number, to: number, color: string, alpha: number) => {
    const g = brush.createLinearGradient(0, Y(from), 0, Y(to))
    g.addColorStop(0, color); g.addColorStop(1, `${color}00`)
    brush.globalAlpha = alpha
    brush.fillStyle = g
    brush.fillRect(0, Math.min(Y(from), Y(to)), wide, Math.abs(Y(to) - Y(from)))
    brush.globalAlpha = 1
  }
  // A crease in the cloth: a shadow with soft edges, and light on the bulge above it.
  const fold = (a: number, y: number, b: number, z: number, color: string, width = 5, alpha = .3) => {
    const middle = [(a + b) / 2, (y + z) / 2 - .008] as const
    for (const k of [1.6, 1, .5]) line([[a, y], middle, [b, z]], shade(color, .5), width * k, alpha * .4)
    line([[a * .8 + b * .2, (y * 4 + z) / 5 + .016], [middle[0], middle[1] + .015], [a * .2 + b * .8, (y + z * 4) / 5 + .016]], shade(color, 1.25), width, alpha * .35)
  }
  return { brush, wide, tall, X, Y, line, patch, band, fade, fold }
}
export type Tailor = ReturnType<typeof tailor>

export type Pattern = 'stripes' | 'checks' | 'buttons' | 'knit' | 'dots' | 'flowers'
export function fabric({ brush, wide, tall }: Pick<Tailor, 'brush' | 'wide' | 'tall'>, color: string, pattern: Pattern | undefined, second: string, size = 1) {
  brush.fillStyle = color
  brush.fillRect(0, 0, wide, tall)
  if (pattern === 'stripes') { brush.fillStyle = second; for (let y = 6 * size; y < tall; y += 20 * size) brush.fillRect(0, y, wide, 10 * size) }
  if (pattern === 'checks') {
    const step = wide / Math.max(4, Math.round(wide / (26 * size)))
    brush.fillStyle = shade(color, .45)
    brush.globalAlpha = .5
    for (let x = 0; x < wide; x += step) brush.fillRect(x, 0, step * .42, tall)
    for (let y = 0; y < tall; y += step) brush.fillRect(0, y, wide, step * .42)
    brush.fillStyle = second
    brush.globalAlpha = .55
    for (let x = step * .7; x < wide; x += step) brush.fillRect(x, 0, 1.6, tall)
    for (let y = step * .7; y < tall; y += step) brush.fillRect(0, y, wide, 1.6)
    brush.globalAlpha = 1
  }
  if (pattern === 'knit') {
    brush.strokeStyle = shade(color, .7)
    brush.globalAlpha = .3
    brush.lineWidth = 1
    for (let x = 0; x < wide; x += 6) { brush.beginPath(); for (let y = 0; y <= tall; y += 4) { brush.lineTo(x + (y / 4 % 2 ? 2 : 0), y) } brush.stroke() }
    brush.globalAlpha = 1
  }
  if (pattern === 'dots' || pattern === 'flowers') for (let i = 0, y = 7; y < tall; y += 13 * size, i++) for (let x = i % 2 ? 7 : 14; x < wide; x += 15 * size) {
    brush.fillStyle = second
    brush.beginPath()
    if (pattern === 'dots') brush.arc(x, y, 2 * size, 0, 7)
    else for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; brush.moveTo(x, y); brush.arc(x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, 1.6, 0, 7) }
    brush.fill()
    if (pattern === 'flowers') { brush.fillStyle = '#f2c14e'; brush.fillRect(x - 1, y - 1, 2, 2) }
  }
}
export type { Page }
