import { coast, island } from '../data/island'
import { clearOfRoads, islandSpan, railOffset } from './roads'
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
      for (const dz of [-22, -10, 10, 22]) plant(x + side * 10, z + dz, 9.5)
      for (const dz of [-5, 5]) seats.push({ x: x + side * 8, z: z + dz, yaw: -side * Math.PI / 2 })
    } else if (market) {
      for (const dz of [-18, -12, -6, 0, 6, 12, 18]) {
        stalls.push({ x: x + side * 5, z: z + dz, yaw: -side * Math.PI / 2 })
        lot(x + side * 5, z + dz, .8, 1.28)
      }
      for (const dz of [-21, 0, 21]) plant(x + side * 13, z + dz, 8.2)
    } else {
      // Narrow façades facing the avenues, with a cut-through in the middle of each block.
      for (const dz of [-21, -10, 10, 21]) {
        const style = (flats.length * 7 + Math.floor(flats.length / 8) * 3) % 13
        const floors = 2 + (style % (z === -213 ? 3 : 4))
        flats.push({ x: x + side * 10, z: z + dz, yaw: side * Math.PI / 2, floors, style })
        lot(x + side * 10, z + dz, 5, 5)
      }
      plant(x, z + side * 12, 9.2)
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
  for (const dz of [-14, 0, 14]) plant(22 + side * 11, -156 + dz, 8.8)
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
  // Second wave of umbrellas across north, mid and south Playa Brisa (keeping open sandy riding lanes).
  { x: 162, z: -298, color: '#2f7f8a' }, { x: 174, z: -300, color: '#e0a33c' },
  { x: 186, z: -296, color: '#d9574a' }, { x: 198, z: -294, color: '#7a5ca0' },
  { x: 176, z: -284, color: '#7a5ca0' }, { x: 190, z: -278, color: '#2f7f8a' },
  { x: 214, z: -270, color: '#e0a33c' }, { x: 214, z: -260, color: '#d9574a' },
  { x: 168, z: -255, color: '#2f7f8a' }, { x: 178, z: -255, color: '#7a5ca0' },
  { x: 214, z: -242, color: '#e0a33c' }, { x: 214, z: -232, color: '#2f7f8a' },
  { x: 172, z: -226, color: '#7a5ca0' }, { x: 180, z: -214, color: '#d9574a' },
  { x: 160, z: -206, color: '#2f7f8a' }, { x: 176, z: -198, color: '#d9574a' },
]
export const beachTents = [
  { x: 166, z: -278, color: '#3ca3b0' },
  { x: 184, z: -244, color: '#f06449' },
  { x: 186, z: -200, color: '#efac39' },
  { x: 198, z: -230, color: '#7a5ca0' },
] as const
export const beachLounge = { x: 163, z: -220 } as const
export const beachNetSouth = { x: 192, z: -214 } as const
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

// Active street roadworks on Isla Brisa's cross-streets (curbside half-lane fenced pits keeping the centerline & opposite lane open).
export const roadworks = [
  { x: -56, z: -252.3, side: -1, kind: 'trench' },
  { x: -4, z: -247.7, side: 1, kind: 'mixer' },
  { x: 48, z: -252.3, side: -1, kind: 'repave' },
  { x: 100, z: -247.7, side: 1, kind: 'pipes' },
] as const
export const potholes: readonly { x: number, z: number, r: number }[] = [
  { x: -64, z: -249.2, r: .62 }, { x: -47, z: -251.5, r: .54 },
  { x: -13, z: -248.5, r: .58 }, { x: 5, z: -251.2, r: .5 },
  { x: 39, z: -248.8, r: .6 }, { x: 58, z: -251.6, r: .55 },
  { x: 91, z: -248.4, r: .56 }, { x: 109, z: -251.1, r: .52 },
]
// Solid enclosures kept separate from cityBodies so the roadworks sit intentionally on curbside lanes.
export const roadworkBodies: readonly Body[] = roadworks.map(({ x, z }) => ({ x, z, w: 3.4, d: 1.15, r: .15, long: true }))

// Green-zone parks & coastal lawns around Isla Brisa.
export const northGazebo = { x: -56, z: -342 } as const
export const playground = { x: 76, z: -340 } as const
export const southWestPark = { x: -62, z: -162 } as const
export const southEastPark = { x: 78, z: -162 } as const
export const greenTables = [
  { x: -46, z: -338, yaw: 0 }, { x: -66, z: -338, yaw: .2 },
  { x: 64, z: -338, yaw: -.15 }, { x: 88, z: -338, yaw: .1 },
  { x: -52, z: -160, yaw: .1 }, { x: -72, z: -162, yaw: -.2 },
  { x: 68, z: -160, yaw: -.1 }, { x: 88, z: -162, yaw: .25 },
  { x: -101, z: -280, yaw: Math.PI / 2 }, { x: -101, z: -220, yaw: Math.PI / 2 },
  { x: -16, z: -162, yaw: 0 }, { x: 52, z: -162, yaw: 0 },
] as const
export const greenShrubs: readonly { x: number, z: number, color: string, size: number }[] = [
  // Plaza de los Tilos four lush lawn beds (around (-4 ± 12, -213 ± 18)).
  ...[-1, 1].flatMap(sx => [-1, 1].flatMap(sz => [
    { x: -4 + sx * 12, z: -213 + sz * 18, color: sx * sz > 0 ? '#e9604a' : '#ab77cc', size: .85 },
    { x: -4 + sx * 15.5, z: -213 + sz * 13, color: '#ecbc47', size: .65 },
    { x: -4 + sx * 8.5, z: -213 + sz * 23, color: '#efb8e8', size: .7 },
  ])),
  // Perimeter green parks (north, west, south lawns & coastal groves).
  ...Array.from({ length: 60 }, (_, i) => {
    const spots = [
      [-86, -334], [-74, -344], [-38, -342], [-22, -340], [54, -342], [98, -342], [114, -336],
      [-99, -304], [-104, -290], [-102, -268], [-103, -234], [-100, -206], [-98, -190],
      [-82, -166], [-42, -164], [-28, -158], [-8, -164], [44, -162], [60, -164], [98, -164], [114, -166],
      [-108, -270], [-108, -232], [-48, -348], [68, -348], [86, -348], [-58, -152], [74, -152],
      [136, -296], [136, -278], [136, -222], [136, -204],
      [-92, -326], [-80, -348], [-30, -348], [-12, -348], [46, -348], [106, -344], [122, -332],
      [-112, -310], [-115, -294], [-114, -278], [-114, -222], [-112, -204], [-108, -184],
      [-92, -168], [-76, -150], [-44, -150], [-20, -150], [4, -152], [40, -152], [64, -150],
      [94, -150], [110, -156], [126, -168], [132, -184], [132, -314], [-105, -242], [-105, -258], [-24, -166],
    ] as const
    const [x, z] = spots[i]!
    const tones = ['#e9604a', '#ecbc47', '#efb8e8', '#ab77cc', '#f6f1e4', '#d9574a']
    return { x, z, color: tones[i % tones.length]!, size: .72 + (i % 4) * .24 }
  }),
]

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
for (const t of beachTents) lot(t.x, t.z, 1.1, 1.1, .16)
for (const side of [-1, 1]) lot(beachNetSouth.x, beachNetSouth.z + side * 4.6, 0, 0, .15)
for (const sx of [-2.2, 2.2]) for (const sz of [-2.2, 2.2]) lot(beachLounge.x + sx, beachLounge.z + sz, 0, 0, .14)
lot(northGazebo.x, northGazebo.z, 0, 0, 2.6)
lot(playground.x, playground.z, 4.6, 2.2, .25)
for (const sx of [-2.2, 2.2]) for (const sz of [-2.2, 2.2]) {
  lot(southWestPark.x + sx, southWestPark.z + sz, 0, 0, .14)
  lot(southEastPark.x + sx, southEastPark.z + sz, 0, 0, .14)
}
for (const t of greenTables) lot(t.x, t.z, .95, .75, .18)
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
for (const [x, z, h] of [[138, -298, 10.6], [140, -284, 9.8], [139, -264, 10.4], [139, -236, 10.2], [140, -218, 9.6], [138, -200, 11.2]] as const) {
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

// Lush outer & inner coastal groves of tall trees framing Isla Brisa while keeping roads, parks and vistas clear.
const keepClear = (x: number, z: number) =>
  !clearOfRoads({ x, z }, 4.5)
  || (Math.abs(x - island.x) < 22 && z > -182)
  || (Math.abs(x - 22) < 26 && z < -326)
  || (Math.abs(x - northGazebo.x) < 7 && Math.abs(z - northGazebo.z) < 7)
  || (Math.abs(x - playground.x) < 10 && Math.abs(z - playground.z) < 7)
  || (Math.abs(x - southWestPark.x) < 6 && Math.abs(z - southWestPark.z) < 6)
  || (Math.abs(x - southEastPark.x) < 6 && Math.abs(z - southEastPark.z) < 6)
  || (Math.abs(x - westPier.x) < 8 && Math.abs(z - westPier.z) < 8)
  || (Math.abs(z + 334) < 3.5 && ((x > -68 && x < -36) || (x > 66 && x < 88)))
  || (Math.abs(z + 157) < 3.5 && ((x > -74 && x < -44) || (x > 62 && x < 88)))
  || (Math.abs(x + 95) < 4.5 && z > -290 && z < -210)
  || greenTables.some(t => Math.hypot(x - t.x, z - t.z) < 3.8)
  || trees.some(t => Math.hypot(x - t.x, z - t.z) < 4.2)

for (let i = 0; i < 110; i++) {
  const angle = i * Math.PI / 55, { x, z } = coast(angle, 14 + 3.5 * Math.sin(7 * angle))
  if (onEastBeach(angle) || i % 11 === 0 || (Math.abs(x - island.x) < 114 && Math.abs(z - island.z) < 82) || keepClear(x, z)) continue
  plant(x, z, 10.2 + 5.8 * Math.cos(i * 3.7) ** 2)
}
for (let i = 0; i < 96; i++) {
  const angle = (i + .5) * Math.PI / 48, { x, z } = coast(angle, 24 + 4 * Math.cos(5 * angle))
  if (onEastBeach(angle) || i % 8 === 0 || (Math.abs(x - island.x) < 114 && Math.abs(z - island.z) < 82) || keepClear(x, z)) continue
  plant(x, z, 11.4 + 4.8 * Math.sin(i * 2.9) ** 2)
}
