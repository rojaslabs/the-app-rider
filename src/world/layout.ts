import { gateways, postsOf } from './gateways'
import { cityBodies, roadworkBodies } from './islandPlan'
import { generator, patches, thicket } from './growth'
import { landmarks, woods } from './outland'
import { rail } from './parapet'
import { nearWater } from './pools'
import { clearGround } from './junctions'

const cream = '#f3debb', pine = '#365c5a', coral = '#ad4f37'
export const homes = [
  [-10, 6, 0, '#ebba7c', coral], [-11, 21, 0, '#9fbfb7', pine],
  [-12, -10, 0, cream, '#974c39'], [12, 19, Math.PI, '#c88667', '#455c66'],
  [13, 30, Math.PI, cream, coral], [35, 12, Math.PI, '#ebc990', pine],
  [55, -6, Math.PI, cream, coral], [55, 25, Math.PI, '#93b3ad', pine],
  [27, 51, Math.PI / 2, cream, coral], [6, 52, Math.PI / 2, '#e8ac7a', pine],
  [-12, -22, 0, cream, pine], [20, 50, Math.PI / 2, cream, coral],
  [37, 50, Math.PI / 2, cream, pine], [36, 29, 0, cream, coral],
] as const

export const lamps = [[-6, 14], [6, 26], [-6, -3], [6, -16], [16, -30],
  [30, -30], [38, -10], [38, 22], [28.6, 34.6], [-6, 39]] as const

// Gardens and squares of the town. Conifers are the ones from eight metres up.
const luck = generator(11), crowns = thicket()
export const trees = ([
  [-9, 15, 6], [9, 12, 7], [-10, 28, 8], [9, 25, 5], [-9, -1, 5],
  [-10, -18, 8], [9, -17, 6], [16, -5, 5], [31.2, -11.5, 8], [36, -15, 6],
  [34, 3, 5], [34, 21, 7], [21, 26, 8], [18, 11.5, 7], [30, 10, 6], [54, -19, 8],
  [-22, 3, 9], [-18, 25, 6], [-15, 41, 8], [-8, 47, 7], [14, 48, 9],
  [31, 56, 8], [41, 52, 7], [55, 40, 10], [61, 16, 8], [65, 4, 7],
  [61, -12, 7], [10, 1, 5], [32, -4, 7], [29.8, 29.4, 6], [18.6, 30, 5],
] as [number, number, number][]).map(([x, z, h]): [number, number, number] => {
  const at = { x: x + 1.5 * (luck() - .5), z: z + 1.5 * (luck() - .5) }, tall = h * (.74 + .5 * luck())
  crowns.add(at.x, at.z, 1.6)
  return [at.x, at.z, h < 8 ? Math.min(7.8, tall) : Math.max(8, tall)]
})
// Loose woods around the old town limits, open wherever a road passes.
for (let i = 0; i < 420; i++) {
  const band = i % 3, t = luck(), deep = luck(), size = luck()
  const x = band === 0 ? -29 + 7 * deep : band === 1 ? 68 + 7 * deep : -28 + 100 * t, z = band === 2 ? 62 + 6 * deep : -26 + 92 * t
  const h = 3.4 + 9 * size ** 1.5
  if (patches(x, z, 13, 6) < .5 || !clearGround({ x, z }, 2) || nearWater({ x, z }, 1.8) || !crowns.fits(x, z, 1 + .1 * h)
    || homes.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 6.5) || woods.some(o => Math.hypot(o.x - x, o.z - z) < 2.2)) continue
  crowns.add(x, z, 1 + .1 * h)
  trees.push([x, z, h])
}

// Straight runs, measured from the first post.
export const fences = [
  [-6.8, 12, 0, 16], [7, 14, 0, 14], [-7, -21, 0, 15],
  [7, -17, 0, 6], [12, -30.8, -Math.PI / 2, 14], [48, -30.8, -Math.PI / 2, 17],
  [38, 0, 0, 27], [52, 4, 0, 12],
  // The orchard behind the houses is closed all around: by the street, between them and beside its gate.
  [33, 33, -Math.PI / 2, 6], [22, 33, -Math.PI / 2, 10], [13, 22.6, 0, 4.7], [22.6, 15.4, -Math.PI / 2, 8.2], [31.9, 15.4, -Math.PI / 2, 5.5],
] as const
// Raised beds of the orchard, from their middle, along the passage.
export const planters = [[29.6, 20.4], [29.6, 24.8], [19.2, 20.2]] as const

export const rocks = [[-15, 12, 1], [-16, 13, .6], [20.6, 17.3, 1.2], [21.9, 16.6, .7],
  [58, 8, .9], [36, -13, .7], [12, -16, .9], [32, 57, 1.4], [-17, 41, 1.2]] as const

// Timber utility poles on the pavements, listed in wiring order.
export const poles = [
  [[-5.9, -16], [-5.9, 1], [-5.9, 20], [-5.9, 37]],
  [[49.9, -16], [49.9, 2], [49.9, 20], [49.9, 37]],
] as const

// Parked cars: position, yaw and paint.
export const cars = [
  [-55, -241.5, Math.PI / 2, '#c96943'], [46, -241.5, Math.PI / 2, '#228078'],
  [-6, -258.5, Math.PI / 2, '#eca32e'], [94, -258.5, Math.PI / 2, '#2e627c'],
  [-9.8, 40.5, 0, '#2ba19e'], [10.4, 35.6, 0, '#db4937'], [29.6, -16, Math.PI / 2, '#ffbc4e'],
] as const

// Rounded rectangles, also used for local ambient occlusion in the ground map.
export const obstacles: { x: number, z: number, w: number, d: number, r: number, solid?: boolean, long?: boolean }[] = []
for (const [x, z, yaw] of homes) {
  const side = yaw === Math.PI / 2
  obstacles.push({ x, z, w: side ? 3.4 : 2.95, d: side ? 2.95 : 3.4, r: .36 })
}
// Bakery counter projects past the front wall.
obstacles.push({ x: -6.53, z: 6, w: .25, d: 2.8, r: .21 })
for (const run of poles) for (const [x, z] of run) obstacles.push({ x, z, w: 0, d: 0, r: .18 })
for (const [x, z, yaw] of cars) obstacles.push({ x, z, w: yaw ? 1.8 : .7, d: yaw ? .7 : 1.8, r: .3 })
for (const [x, z] of lamps) obstacles.push({ x, z, w: 0, d: 0, r: .21 })
for (const [x, z, h] of trees) obstacles.push({ x, z, w: 0, d: 0, r: .04 * h })
for (const [x, z, r] of rocks) obstacles.push({ x, z, w: 0, d: 0, r })
for (const [x, z, yaw, length] of fences) {
  const w = yaw ? (length - 1) / 2 : 0, d = yaw ? 0 : (length - 1) / 2
  obstacles.push({ x: x - w, z: z + d, w, d, r: .16, long: true })
}
for (const [x, z] of planters) obstacles.push({ x, z, w: .55, d: 1.45, r: .16 })
for (const gate of gateways) for (const { x, z, r } of postsOf(gate)) obstacles.push({ x, z, w: 0, d: 0, r })
obstacles.push(...landmarks, ...woods.map(({ x, z, h }) => ({ x, z, w: 0, d: 0, r: .035 * h })))
obstacles.push(...rail.map(({ x, z }) => ({ x, z, w: 0, d: 0, r: .16 })))
obstacles.push(...cityBodies, ...roadworkBodies)
