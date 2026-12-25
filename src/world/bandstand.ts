import type { Point } from '../core/contracts'

// The bandstand for whoever builds it and whoever walks up to play there.
export const bandstand = { x: 44, z: 334 }
export const deck = .83 // metres from the ground to the boards
// Steps up to the side without a railing: which way they come down, and how each one is.
const down = Math.PI * 5 / 8
export const stairs = { x: Math.sin(down), z: Math.cos(down), yaw: down, from: 3.88, tread: .32, rise: .22, count: 4, wide: 1.7 }
// A spot by metres from the middle: towards the benches and to their left.
export const onDeck = (x: number, z: number) => ({ x: bandstand.x + x, z: bandstand.z + z })
export const alongStairs = (metres: number) => onDeck(stairs.x * metres, stairs.z * metres)

// Where each one plays, and the table for whatever people bring. `yaw` faces the benches.
export const spots = {
  bass: { ...onDeck(-.7, -1.25), yaw: Math.PI / 2 + .15 }, accordion: { ...onDeck(.75, .1), yaw: Math.PI / 2 }, guitar: { ...onDeck(-.35, 1.75), yaw: Math.PI / 2 + .3 },
}
export const table = { ...onDeck(1.75, 2.15), up: .752 }
// From the lane, between the benches and up the steps.
export const aisle = { x: 50.3, z: 333.6 }
export const climb = [alongStairs(5.6), alongStairs(3.2)] as const
export const beside = onDeck(1.6, 1.3) // the table

// What people stand on around there: the boards, the steps or the ground.
export function underfoot(p: Point, height: (p: Point) => number) {
  const dx = p.x - bandstand.x, dz = p.z - bandstand.z, away = Math.hypot(dx, dz)
  if (away > 5.6) return height(p)
  const top = height(bandstand) + deck, out = dx * stairs.x + dz * stairs.z
  if (away < 3.8 || out < 3.8 && away < 4) return top
  return Math.abs(dx * stairs.z - dz * stairs.x) < stairs.wide / 2 + .15 ? Math.max(height(p), top - stairs.rise * Math.max(0, out - 3.75) / stairs.tread) : height(p)
}

// Music from sunset to midnight. Hours count from noon here, so that an evening is one stretch.
export const sinceNoon = (hour: number) => (hour + 12) % 24
export const evening = { from: 6, to: 12 }
export const playing = (hour: number) => { const h = sinceNoon(hour); return h >= evening.from && h < evening.to }
