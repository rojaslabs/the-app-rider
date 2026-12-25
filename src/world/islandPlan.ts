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
export const rocks: { x: number, z: number, yaw: number }[] = []
for (let i = 0; i < 78; i++) {
  const { x, z } = coast(i * Math.PI / 39, 2.6 + 2 * Math.cos(i * 3.7)), yaw = i * 1.4
  if (Math.abs(x - island.x) < 12 || i % 12 < 4) continue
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
  if (Math.abs(x - island.x) < 24 || i % 7 === 0 || (Math.abs(x - island.x) < 115 && Math.abs(z - island.z) < 84)) continue
  plant(x, z, 5.5 + 3 * Math.cos(i * 3.7) ** 2)
}
