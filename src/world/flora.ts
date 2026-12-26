import type { Brush } from './palette'

const fraction = (v: number) => v - Math.floor(v)
// Every tree keeps its own shape: the same height and seed always give the same one.
const fortune = (h: number, seed: number) => (k: number) => fraction(Math.sin(h * 12.9898 + seed * 78.233 + k * 37.719) * 43758.5453)
const shade = (color: string, by: number) => {
  const value = parseInt(color.slice(1), 16), part = (s: number) => Math.max(0, Math.min(255, Math.round(((value >> s) & 255) * by)))
  return '#' + ((1 << 24) + (part(16) << 16) + (part(8) << 8) + part(0)).toString(16).slice(1)
}

export function pine(tree: ReturnType<Brush>, h: number, turn: number) {
  const bark = '#634338', luck = fortune(h, turn), tone = .84 + .32 * luck(1)
  // Hardly any trunk is upright: wind and neighbours push it a little to one side.
  const lean = .055 * luck(2) ** 2, way = luck(3) * 6.3, lx = Math.sin(way) * lean, lz = Math.cos(way) * lean
  tree('pole', bark, lx * h * .39, h * .39, lz * h * .39, h * .018, h * .84, h * .018, 0, lz, -lx)
  // Umbrella crowns and upswept limbs distinguish araucarias from firs.
  if (Math.abs(turn) % 4 === 2) {
    for (let j = 0; j < 13; j++) {
      const angle = j * 2.4 + luck(j + 10), reach = h * (.24 - j * .011) * (.75 + .5 * luck(j + 30))
      const x = Math.sin(angle) * reach + lx * h * .7, z = Math.cos(angle) * reach + lz * h * .7
      const y = h * (.67 + .025 * j + .04 * luck(j + 50))
      tree('box', bark, x / 2, y - reach * .18, z / 2, .11, .13, reach * 1.1, angle, -.35)
      tree('aspen', shade(j < 6 ? '#246362' : '#428874', tone), x, y, z, h * (.09 + .05 * luck(j + 70)), h * .068, h * (.09 + .05 * luck(j + 90)), angle)
    }
    return
  }
  const needles = ['#174654', '#1e585c', '#286c66', '#368275', '#5a9774', '#6aa27a']
  // Slender or broad, bare below or skirted to the ground, with ragged tiers.
  const tiers = h < 6 ? 3 : 4 + Math.floor(luck(4) * 2.4), girth = .74 + .5 * luck(5), low = .09 + .2 * luck(6) ** 2
  for (let j = 0; j < tiers; j++) {
    const t = j / (tiers - 1), tall = (.44 - .15 * t) * (4.6 / tiers) ** .6, foot = low + (.79 - low) * t
    const radius = h * .222 * girth * (1 - .7 * t) * (.84 + .32 * luck(j + 10)), y = foot + tall / 2
    const stray = .034 * (1 - t) * luck(j + 20), aside = luck(j + 30) * 6.3
    tree('fir', shade(needles[Math.round(t * (needles.length - 1))]!, tone), h * (lx * y + stray * Math.sin(aside)), h * y, h * (lz * y + stray * Math.cos(aside)),
      radius, h * tall, radius * (.84 + .3 * luck(j + 40)), luck(j + 50) * 6.3, .11 * (luck(j + 60) - .5) + lz, .11 * (luck(j + 70) - .5) - lx)
  }
}

export function aspen(tree: ReturnType<Brush>, h: number, turn: number, gold: boolean) {
  const luck = fortune(h, turn), tone = .88 + .22 * luck(1)
  const palette = !gold ? ['#39755b', '#72a449', '#adbf53', '#cddb73']
    : turn % 3 ? ['#c8572d', '#e78029', '#ffb633', '#ffda61']
      : ['#a73e3c', '#d95231', '#f57732', '#ffad42']
  const lean = .12 * luck(2) ** 2, way = luck(3) * 6.3, lx = Math.sin(way) * lean, lz = Math.cos(way) * lean
  tree('pole', '#734536', lx * h * .33, h * .33, lz * h * .33, h * .022, h * .72, h * .022, 0, lz, -lx)
  // Round and wide in the open, tall and narrow among others; always heavier on one side.
  const clumps = Math.round(9 + 4 * luck(4) + Math.max(0, h - 5) * .9), wide = .78 + .5 * luck(5), heavy = luck(6) * 6.3
  for (let j = 0; j < clumps; j++) {
    const t = j / (clumps - 1), a = j * 2.4 + 1.5 * luck(j + 10)
    const reach = h * wide * (.235 - .17 * t) * (.45 + .7 * luck(j + 20) + .3 * Math.cos(a - heavy))
    const y = h * (.45 + (.5 - .1 * (wide - 1)) * t + .05 * luck(j + 30))
    const x = Math.sin(a) * reach + lx * y, z = Math.cos(a) * reach + lz * y
    if (j < 5) tree('box', '#734536', (x + lx * h * .4) / 2, y - reach * .56, (z + lz * h * .4) / 2, .088, .093, reach * 1.55, a, -.84)
    const r = h * (.075 + .085 * luck(j + 40)) * (1.08 - .3 * t) * Math.sqrt(wide)
    tree('aspen', shade(palette[Math.min(3, Math.floor(t * 3.2 + luck(j + 50) * .8))]!, tone), x, y, z, r, r * (.95 + .35 * luck(j + 60)), r * (.9 + .35 * luck(j + 70)), a, turn)
  }
}

export function bush(tree: ReturnType<Brush>, h: number, turn: number) {
  const luck = fortune(h, turn), tone = .82 + .36 * luck(1), clumps = 2 + Math.floor(luck(2) * 3.6)
  for (let j = 0; j < clumps; j++) {
    const a = j * 2.2 + 1.8 * luck(j + 10), reach = j ? h * (.2 + .34 * luck(j + 20)) : 0, s = h * (j ? .2 + .16 * luck(j + 30) : .36 + .1 * luck(3))
    tree('aspen', shade(j % 2 ? '#789c49' : '#5f8c41', tone), Math.sin(a) * reach, s * .62, Math.cos(a) * reach, s * 1.12, s * (.8 + .3 * luck(j + 40)), s, a)
  }
}

// Colossal ancient forest giants (mossy redwoods / old-growth oaks) with buttressed roots and towering spreading crowns.
export function giant(tree: ReturnType<Brush>, h: number, turn: number) {
  const luck = fortune(h, turn), tone = .84 + .28 * luck(1), bark = '#4a3228', moss = '#3d6e4c'
  const lean = .04 * luck(2), way = luck(3) * 6.3, lx = Math.sin(way) * lean, lz = Math.cos(way) * lean
  // Massive fluted trunk and buttressed roots gripping the mossy ground.
  tree('pole', bark, lx * h * .38, h * .38, lz * h * .38, h * .034, h * .8, h * .034, 0, lz, -lx)
  for (let r = 0; r < 5; r++) {
    const a = r * 1.256 + luck(r + 4) * .5
    tree('box', bark, Math.sin(a) * h * .036, h * .05, Math.cos(a) * h * .036, h * .026, h * .14, h * .055, a, .35)
    if (r % 2 === 0) tree('leaf', moss, Math.sin(a) * h * .045, h * .04, Math.cos(a) * h * .045, h * .03, h * .025, h * .03, r)
  }
  // Sweeping high boughs carrying wide emerald, deep-jade and misty-teal canopy layers.
  const canopy = ['#1d4f46', '#27634e', '#327855', '#428c5c']
  const boughs = 15
  for (let j = 0; j < boughs; j++) {
    const t = j / (boughs - 1), a = j * 2.399 + luck(j + 12) * .6
    const reach = h * (.26 - .15 * t) * (.68 + .48 * luck(j + 30))
    const y = h * (.5 + .45 * t + .04 * luck(j + 50))
    const x = Math.sin(a) * reach + lx * y, z = Math.cos(a) * reach + lz * y
    if (j < 8) tree('box', bark, x * .52, y - reach * .24, z * .52, h * .011, h * .012, reach * 1.15, a, -.42)
    const r = h * (.11 + .07 * luck(j + 70)) * (1.08 - .28 * t)
    tree('aspen', shade(canopy[Math.min(3, Math.floor(t * 3.4 + luck(j + 90) * .6))]!, tone), x, y, z, r * 1.18, r * .72, r * 1.05, a, turn)
  }
}
