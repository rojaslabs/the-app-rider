import { coast, island } from '../data/island'
import { islandSpan, railOffset } from './roads'
import type { Body } from './zones'

// The same lots supply the buildings, the solid walls and the clear paths between them.
export const cityBodies: Body[] = []
const lot = (x: number, z: number, w: number, d: number, r = .15) =>
  cityBodies.push({ x, z, w, d, r, ...(w > 2 || d > 2 ? { long: true } : {}) })

export const blocks = [-56, -4, 48, 100].flatMap(x => [-213, -287].map(z => ({ x, z })))
export const flats: { x: number, z: number, yaw: number, floors: number, style: number }[] = []
export const stalls: { x: number, z: number, yaw: number }[] = []
export const lamps: { x: number, z: number }[] = []
export const seats: { x: number, z: number, yaw: number }[] = []
export const trees: { x: number, z: number, height: number }[] = []
function plant(x: number, z: number, height: number) {
  trees.push({ x, z, height })
  lot(x, z, 0, 0, height * .036)
}

for (const { x, z } of blocks) {
  const square = x === -4 && z === -213, market = x === 100 && z === -213
  for (const side of [-1, 1]) {
    for (const dz of [-23, 23]) lamps.push({ x: x + side * 19, z: z + dz })
    for (const dz of [-13, 13]) plant(x + side * 18, z + dz, 6.5)
    if (square) {
      for (const dz of [-22, -10, 10, 22]) plant(x + side * 10, z + dz, 8)
      for (const dz of [-5, 5]) seats.push({ x: x + side * 8, z: z + dz, yaw: -side * Math.PI / 2 })
    } else if (market) {
      for (const dz of [-18, -12, -6, 0, 6, 12, 18]) {
        stalls.push({ x: x + side * 5, z: z + dz, yaw: -side * Math.PI / 2 })
        lot(x + side * 5, z + dz, .8, 1.28)
      }
      for (const dz of [-21, 0, 21]) plant(x + side * 13, z + dz, 7)
    } else {
      // Narrow façades facing the avenues, with a cut-through in the middle of each block.
      for (const dz of [-21, -10, 10, 21]) {
        const style = (flats.length * 7 + Math.floor(flats.length / 8) * 3) % 13
        const floors = 2 + (style % (z === -213 ? 3 : 4))
        flats.push({ x: x + side * 10, z: z + dz, yaw: side * Math.PI / 2, floors, style })
        lot(x + side * 10, z + dz, 5, 5)
      }
      plant(x, z + side * 12, 8)
    }
  }
}
for (const { x, z } of lamps) lot(x, z, 0, 0)
for (const { x, z } of seats) lot(x, z, .23, .8)
lot(-4, -213, 0, 0, 4)
lot(22, -341, 5, 5)
// The rail still separates the ramp from the rideable beach on both sides of the landing.
const railStart = islandSpan[3]!.z, railEnd = islandSpan.at(-1)!.z
for (const side of [-1, 1]) {
  lot(island.x + side * railOffset, (railStart + railEnd) / 2, 0, (railStart - railEnd) / 2, .085)
  lot(-4 + side * 3, -184, 0, 0, .1)
  lot(22 + side * 12, -341, 7, 4)
  lot(22 + side * 6.3, -151, .38, .38)
  for (const dz of [-14, 0, 14]) plant(22 + side * 11, -156 + dz, 6)
}

// Playa Brisa: wide golden beach along the eastern flank, clear of roads and open to ride across.
export const beachKiosk = { x: 158, z: -228, yaw: Math.PI / 2 } as const
export const beachArch = { x: 142, z: -250 } as const
export const beachFire = { x: 168, z: -241 } as const
export const beachNet = { x: 196, z: -265 } as const
export const beachTowers = [
  { x: 176, z: -278, yaw: Math.PI / 2 },
  { x: 174, z: -219, yaw: Math.PI / 2 },
] as const
export const beachUmbrellas: readonly { x: number, z: number, color: string }[] = [
  { x: 168, z: -290, color: '#d9574a' }, { x: 180, z: -292, color: '#2f7f8a' },
  { x: 192, z: -285, color: '#e0a33c' }, { x: 170, z: -270, color: '#2f7f8a' },
  { x: 185, z: -274, color: '#7a5ca0' }, { x: 174, z: -258, color: '#e0a33c' },
  { x: 186, z: -257, color: '#d9574a' }, { x: 178, z: -242, color: '#7a5ca0' },
  { x: 192, z: -240, color: '#2f7f8a' }, { x: 201, z: -234, color: '#e0a33c' },
  { x: 186, z: -224, color: '#d9574a' }, { x: 196, z: -217, color: '#7a5ca0' },
  { x: 172, z: -209, color: '#e0a33c' }, { x: 184, z: -205, color: '#2f7f8a' },
  { x: 165, z: -200, color: '#d9574a' }, { x: 198, z: -278, color: '#e0a33c' },
  { x: 164, z: -280, color: '#7a5ca0' }, { x: 204, z: -288, color: '#d9574a' },
  { x: 210, z: -254, color: '#2f7f8a' }, { x: 165, z: -246, color: '#efac39' },
  { x: 180, z: -232, color: '#d9574a' }, { x: 164, z: -218, color: '#2f7f8a' },
  { x: 198, z: -208, color: '#e0a33c' }, { x: 208, z: -226, color: '#7a5ca0' },
]
export const beachCabanas = [
  { x: 158, z: -272, color: '#2e8788' },
  { x: 158, z: -266, color: '#d9574a' },
  { x: 158, z: -260, color: '#efac39' },
  { x: 158, z: -255, color: '#7a5ca0' },
] as const
export const beachShowers = [
  { x: 152.5, z: -280 }, { x: 152.5, z: -242 }, { x: 152.5, z: -216 },
] as const
export const beachCanoes = [
  { x: 210, z: -282, yaw: 1.35, color: '#2f7fa8' },
  { x: 212, z: -277, yaw: 1.52, color: '#e0a33c' },
  { x: 208, z: -213, yaw: 1.72, color: '#c9493b' },
  { x: 214, z: -220, yaw: 1.48, color: '#2e8788' },
] as const
export const beachLamps = [-290, -268, -232, -210].map(z => ({ x: 145.5, z }))
export const beachSeats = [-280, -260, -240, -220].map(z => ({ x: 145.5, z, yaw: Math.PI / 2 }))

// Feature corners & micro-landmarks on Isla Brisa.
export const phoneBooth = { x: 29.5, z: -242.5 } as const
export const flowerCart = { x: 13.5, z: -186.5 } as const
export const lemonCart = { x: -15.5, z: -201 } as const
export const newsstand = { x: 30.8, z: -314.5 } as const
export const westPier = { x: -108, z: -250 } as const
export const plazaPergolas = [
  { x: -16, z: -237 }, { x: 8, z: -237 }, { x: -16, z: -189 }, { x: 8, z: -189 },
] as const

// Urban street details across Isla Brisa: bins, hydrants, postboxes, planters, sidewalk cafés, bike racks & notice boards.
export const bins: { x: number, z: number }[] = []
export const hydrants: { x: number, z: number }[] = []
export const postboxes: { x: number, z: number, yaw: number }[] = []
export const planters: { x: number, z: number, color: string }[] = []
export const cafes: { x: number, z: number, color: string }[] = []
export const bikeRacks: { x: number, z: number, yaw: number }[] = []
export const noticeBoards: { x: number, z: number, yaw: number }[] = []
const petalTones = ['#e9604a', '#ecbc47', '#efb8e8', '#ab77cc', '#f4c56b', '#d9574a']
const cafeTones = ['#c44842', '#277472', '#efac39', '#467898']

for (const { x, z } of blocks) {
  const square = x === -4 && z === -213, market = x === 100 && z === -213
  for (const side of [-1, 1]) {
    bins.push({ x: x + side * 18.6, z: z + side * 27.2 })
    hydrants.push({ x: x + side * 18.6, z: z - side * 27.2 })
    if (!square && !market) {
      // Planters flanking the central cut-through on every residential block.
      planters.push({ x: x + side * 18.4, z: z - 4.4, color: petalTones[(planters.length * 3) % petalTones.length]! })
      planters.push({ x: x + side * 18.4, z: z + 4.4, color: petalTones[(planters.length * 3 + 1) % petalTones.length]! })
      // Sidewalk café table tucked against the inner recess of the central alley (clear of curb walkers).
      cafes.push({ x: x + side * 12.2, z: z + side * 1.4, color: cafeTones[cafes.length % cafeTones.length]! })
    }
  }
  if (!square && !market) {
    postboxes.push({ x: x - 18.5, z: z - 17, yaw: -Math.PI / 2 })
    planters.push({ x: x - 7, z: z + 28.5, color: petalTones[planters.length % petalTones.length]! })
    planters.push({ x: x + 7, z: z - 28.5, color: petalTones[planters.length % petalTones.length]! })
  }
}
// Extra bins, planters, bike racks and notice boards around the landmarks and Playa Brisa.
bins.push(
  { x: -15, z: -227 }, { x: 7, z: -199 }, { x: 92, z: -229 }, { x: 108, z: -197 },
  { x: 14, z: -335.4 }, { x: 30, z: -335.4 },
  { x: 145.5, z: -274 }, { x: 145.5, z: -255 }, { x: 145.5, z: -245 }, { x: 145.5, z: -226 },
)
postboxes.push({ x: 7, z: -335.4, yaw: 0 }, { x: 100 - 15.5, z: -185.5, yaw: 0 })
planters.push(
  { x: 16, z: -335.6, color: '#e9604a' }, { x: 28, z: -335.6, color: '#ecbc47' },
  { x: -13, z: -186, color: '#efb8e8' }, { x: 5, z: -186, color: '#ecbc47' },
  { x: 93, z: -186, color: '#e9604a' }, { x: 107, z: -186, color: '#ab77cc' },
)
bikeRacks.push(
  { x: 34, z: -335.5, yaw: 0 },
  { x: -16, z: -186.5, yaw: 0 },
  { x: 88, z: -186.5, yaw: 0 },
  { x: 145.5, z: -236, yaw: Math.PI / 2 },
)
noticeBoards.push(
  { x: 48 - 18.4, z: -186.5, yaw: 0 },
  { x: -4 + 18.4, z: -241.5, yaw: Math.PI },
  { x: -56 + 18.4, z: -241.5, yaw: Math.PI },
  { x: 100 - 18.4, z: -241.5, yaw: Math.PI },
)

for (const b of bins) lot(b.x, b.z, 0, 0, .28)
for (const h of hydrants) lot(h.x, h.z, 0, 0, .22)
for (const p of postboxes) lot(p.x, p.z, .22, .22, .16)
for (const p of planters) lot(p.x, p.z, .45, .45, .15)
for (const c of cafes) lot(c.x, c.z, .75, .75, .18)
for (const r of bikeRacks) lot(r.x, r.z, r.yaw ? .45 : 1.3, r.yaw ? 1.3 : .45, .16)
for (const n of noticeBoards) lot(n.x, n.z, .75, .18, .15)
for (const c of beachCabanas) lot(c.x, c.z, 1.15, 1.15, .16)
for (const s of beachShowers) lot(s.x, s.z, 0, 0, .18)
lot(phoneBooth.x, phoneBooth.z, .45, .45, .16)
lot(flowerCart.x, flowerCart.z, 1.1, .6, .18)
lot(lemonCart.x, lemonCart.z, 1.1, .6, .18)
lot(newsstand.x, newsstand.z, 1.2, .85, .18)
// Courtyard pergola corner posts (wide 4.8 m ride-through centre kept open).
for (const { x, z } of blocks) {
  if ((x === -4 && z === -213) || (x === 100 && z === -213)) continue
  for (const sx of [-2.5, 2.5]) for (const sz of [-2.5, 2.5]) lot(x + sx, z + sz, 0, 0, .14)
}
for (const p of plazaPergolas) for (const sx of [-1.8, 1.8]) for (const sz of [-1.8, 1.8]) lot(p.x + sx, p.z + sz, 0, 0, .12)

lot(beachKiosk.x, beachKiosk.z, 2.2, 3.2, .25)
lot(162, -235, .4, .9, .2) // surfboards rack beside the kiosk
for (const side of [-1, 1]) lot(beachArch.x, beachArch.z + side * 4.4, .32, .32, .12)
lot(beachFire.x, beachFire.z, 0, 0, .9)
for (const side of [-1, 1]) lot(beachNet.x, beachNet.z + side * 4.6, 0, 0, .15)
for (const t of beachTowers) lot(t.x, t.z, .95, .95, .25)
for (const u of beachUmbrellas) lot(u.x, u.z, 0, 0, .14)
for (const c of beachCanoes) lot(c.x, c.z, 1.4, .4, .25)
for (const l of beachLamps) lot(l.x, l.z, 0, 0, .15)
for (const s of beachSeats) lot(s.x, s.z, .23, .8, .15)
for (const [x, z, h] of [[138, -298, 7.6], [140, -284, 6.8], [139, -264, 7.2], [139, -236, 7.0], [140, -218, 6.6], [138, -200, 7.8]] as const) {
  plant(x, z, h)
}

const onEastBeach = (angle: number) => angle < .62 || angle > Math.PI * 2 - .62
export const rocks: { x: number, z: number, yaw: number }[] = []
for (let i = 0; i < 78; i++) {
  const angle = i * Math.PI / 39, { x, z } = coast(angle, 2.6 + 2 * Math.cos(i * 3.7)), yaw = i * 1.4
  if (Math.abs(x - island.x) < 12 || i % 12 < 4 || onEastBeach(angle)) continue
  rocks.push({ x, z, yaw })
  lot(x, z, 0, 0, 1.55)
  lot(x + 1.7 * Math.cos(yaw) + Math.sin(yaw), z + Math.cos(yaw) - 1.7 * Math.sin(yaw), 0, 0, .72)
}

export const paved = (x: number, z: number) => (Math.abs(x - island.x) < 20 && z < -328 && z > -337)
  || blocks.some(o => Math.abs(x - o.x) < 20 && Math.abs(z - o.z) < 31
  && !(o.x === -4 && o.z === -213 && Math.abs(x - o.x) > 6 && Math.abs(x - o.x) < 18 && Math.abs(z - o.z) > 8 && Math.abs(z - o.z) < 28))

// Broken lines of trees on the shore leave views through to the water.
for (let i = 0; i < 90; i++) {
  const angle = i * Math.PI / 45, { x, z } = coast(angle, 16 + 3 * Math.sin(7 * angle))
  if (Math.abs(x - island.x) < 24 || i % 7 === 0 || onEastBeach(angle) || (Math.abs(x - island.x) < 115 && Math.abs(z - island.z) < 84)) continue
  plant(x, z, 5.5 + 3 * Math.cos(i * 3.7) ** 2)
}
