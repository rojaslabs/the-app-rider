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
  // Usual speed on the open road and on the ring, and the share of it that suits each driver. The
  // special ones make up ground at `chase` while far behind the rider, and go past at `pass`.
  pace: { open: number, ring: number, tempers: readonly number[], chase?: number, pass?: number }
  accel: number
  ease: number // how hard it slows down when nothing is in the way, m/s²
  colours: readonly string[]
  horn: Horn
  voice?: string // what it lets be heard on its way, a row of src/audio/performers.ts
  engine?: number // pitch of its engine, lower the bigger it is
  routes: 'all' | readonly string[] // names from roads.ts; it only takes others to come back to them
  share: number // how often it turns up among the special ones
  stops: number // seconds at every bus stop of its road, 0 when it passes by
  // What it does for the rider: nothing, a rope to hold on to or still air behind it.
  help: Help
  tow?: {
    waiting: number, wait: number // speed after hearing the bell, and for how long
    towing: number, accel: number // speed with the rider behind, and how gently it gets there
    after: number // seconds it keeps that speed once the rider lets go, so nobody runs into it
    rope: number, height: number // loose length, and where it is tied to the tail
    // Instead of a rope, a bar half as wide as this, `rope` metres off the tail. `trail` is where the rider
    // settles, measured from the tail, when it is not the usual distance.
    rail?: number, trail?: number
  }
  // The air stands still behind a tall box. It waits for nobody, but slows down to `speed` with a rider
  // less than `within` metres behind its tail.
  draft?: { speed: number, within: number }
}

export const fleet = {
  car: {
    id: 'car', length: 4.2, width: 1.8, axle: 1.3,
    circles: [{ at: -1.15, r: .95 }, { at: 0, r: .95 }, { at: 1.15, r: .95 }],
    pace: { open: 12, ring: 8.5, tempers: [.86, .91, .96, 1.01] }, accel: 2.2, ease: 9,
    colours: ['#2f7f78', '#d9a13b', '#c9493b', '#e9e4d6', '#3f5f8a', '#6c4a63'],
    horn: 'honk', routes: 'all', share: 0, stops: 0, help: 'none',
  },
  // Yellow city cabs with checkered doors and a glowing rooftop sign, cruising Isla Brisa.
  taxi: {
    id: 'taxi', length: 4.2, width: 1.8, axle: 1.3,
    circles: [{ at: -1.15, r: .95 }, { at: 0, r: .95 }, { at: 1.15, r: .95 }],
    pace: { open: 8.2, ring: 7.4, tempers: [.9, .95, 1.0, 1.04] }, accel: 2.1, ease: 9,
    colours: ['#f2be26', '#ebb01e'],
    horn: 'toot', routes: ['promenade', 'avenue0', 'avenue1', 'avenue2'], share: 0, stops: 0, help: 'none',
  },
  pickup: {
    id: 'pickup', length: 4.6, width: 1.9, axle: 1.45,
    circles: [{ at: -1.3, r: 1 }, { at: 0, r: 1 }, { at: 1.3, r: 1 }],
    pace: { open: 7, ring: 7, tempers: [1], chase: 11, pass: 10 }, accel: 1.8, ease: 2.6,
    colours: ['#7fae9b'],
    horn: 'toot', engine: 1, routes: ['circuit'], share: 3, stops: 0, help: 'rope',
    tow: { waiting: 4.5, wait: 8, towing: 9.5, accel: .9, after: 4, rope: 1.6, height: .8 },
  },
  // Slower than a bicycle, among the fields. What it pulls hardly notices.
  tractor: {
    id: 'tractor', length: 4.4, width: 2, axle: 1.2,
    circles: [{ at: -1.1, r: 1.1 }, { at: 0, r: 1.1 }, { at: 1.1, r: 1.1 }],
    pace: { open: 4.5, ring: 4.5, tempers: [1], chase: 6.5, pass: 6.5 }, accel: .8, ease: 2,
    colours: ['#3f6f9f'],
    horn: 'toot', engine: .62, routes: ['valley', 'plain', 'circuit'], share: 2, stops: 0, help: 'rope',
    tow: { waiting: 3.5, wait: 8, towing: 5, accel: .35, after: 4, rope: 1.6, height: .72 },
  },
  icecream: {
    id: 'icecream', length: 4.8, width: 2, axle: 1.5,
    circles: [{ at: -1.35, r: 1.05 }, { at: 0, r: 1.05 }, { at: 1.35, r: 1.05 }],
    pace: { open: 6, ring: 6, tempers: [1], chase: 10, pass: 9 }, accel: 1.4, ease: 2.4,
    colours: ['#eeb0bd'],
    horn: 'toot', voice: 'icecream', engine: 1.2, routes: ['circuit', 'valley', 'port'], share: 2, stops: 0, help: 'rope',
    tow: { waiting: 4, wait: 8, towing: 8, accel: .8, after: 4, rope: 1.6, height: .74 },
  },
  // Too long for the bends of the port and the narrow roads: it keeps to the wide one.
  bus: {
    id: 'bus', length: 8.4, width: 2.4, axle: 2.4,
    circles: [{ at: -2.95, r: 1.25 }, { at: -1, r: 1.25 }, { at: 1, r: 1.25 }, { at: 2.95, r: 1.25 }],
    pace: { open: 9, ring: 8, tempers: [1], chase: 11, pass: 10 }, accel: 1.2, ease: 2,
    colours: ['#2f6d8c'],
    horn: 'honk', engine: .78, routes: ['circuit'], share: 2, stops: 6, help: 'rope',
    tow: { waiting: 4.5, wait: 8, towing: 11, accel: .7, after: 4, rope: .8, height: 1.14, rail: .95, trail: 1.22 },
  },
  // The fruit lorry. Nothing to hold on to, but a wall that parts the wind.
  truck: {
    id: 'truck', length: 9, width: 2.5, axle: 2.8,
    circles: [{ at: -3.2, r: 1.3 }, { at: -1.1, r: 1.3 }, { at: 1.1, r: 1.3 }, { at: 3.2, r: 1.3 }],
    pace: { open: 12, ring: 8.5, tempers: [1], pass: 10 }, accel: 1.1, ease: 2,
    colours: ['#7a3548'],
    horn: 'honk', engine: .58, routes: ['circuit'], share: 2, stops: 0, help: 'draft',
    draft: { speed: 9, within: 25 },
  },
} as const satisfies Record<string, VehicleType>
export type VehicleId = keyof typeof fleet
