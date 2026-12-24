// Everything that drives around the valley. The traffic only reads this table: a new kind of vehicle is
// a row here and its bodywork in cars.ts. Metres, seconds and metres per second.
export type Help = 'rope' | 'draft' | 'none'
export type Horn = 'honk' | 'toot'
export type VehicleType = {
  id: string
  length: number, width: number
  // Collision circles, `at` metres ahead of the middle.
  circles: readonly { at: number, r: number }[]
  axle: number // from the middle to each axle
  // Usual speed on the open road and on the ring, and the share of it that suits each driver.
  pace: { open: number, ring: number, tempers: readonly number[] }
  accel: number
  ease: number // how hard it slows down when nothing is in the way, m/s²
  colours: readonly string[]
  horn: Horn
  routes: 'all' | readonly string[] // names from roads.ts; it only crosses the ring to come back to them
  share: number // how often it turns up among the special ones
  stops: number // seconds at every bus stop, 0 when it passes by
  // What it does for the rider: nothing, a rope to hold on to or still air behind it.
  help: Help
  tow?: {
    waiting: number, wait: number // speed after hearing the bell, and for how long
    towing: number, accel: number // speed with the rider behind, and how gently it gets there
    after: number // seconds it keeps that speed once the rider lets go, so nobody runs into it
    rope: number, height: number // loose length, and where it is tied to the tail
  }
}

export const fleet = {
  car: {
    id: 'car', length: 4.2, width: 1.8, axle: 1.3,
    circles: [{ at: -1.15, r: .95 }, { at: 0, r: .95 }, { at: 1.15, r: .95 }],
    pace: { open: 12, ring: 8.5, tempers: [.86, .91, .96, 1.01] }, accel: 2.2, ease: 9,
    colours: ['#2f7f78', '#d9a13b', '#c9493b', '#e9e4d6', '#3f5f8a', '#6c4a63'],
    horn: 'honk', routes: 'all', share: 0, stops: 0, help: 'none',
  },
  pickup: {
    id: 'pickup', length: 4.6, width: 1.9, axle: 1.45,
    circles: [{ at: -1.3, r: 1 }, { at: 0, r: 1 }, { at: 1.3, r: 1 }],
    pace: { open: 7, ring: 7, tempers: [1] }, accel: 1.8, ease: 2.6,
    colours: ['#7fae9b'],
    horn: 'toot', routes: ['circuit'], share: 1, stops: 0, help: 'rope',
    tow: { waiting: 4.5, wait: 8, towing: 9.5, accel: .9, after: 4, rope: 1.6, height: .8 },
  },
} as const satisfies Record<string, VehicleType>
export type VehicleId = keyof typeof fleet
