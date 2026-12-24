// Everything that drives around the valley. The traffic only reads this table: a new kind of vehicle is
// a row here and its bodywork in cars.ts. Metres, seconds and metres per second.
export type Help = 'rope' | 'draft' | 'none'
export type VehicleType = {
  id: string
  length: number, width: number
  // Collision circles, `at` metres ahead of the middle.
  circles: readonly { at: number, r: number }[]
  axle: number // from the middle to each axle
  // Usual speed on the open road and on the ring, and the share of it that suits each driver.
  pace: { open: number, ring: number, tempers: readonly number[] }
  accel: number
  colours: readonly string[]
  // What it does for the rider: nothing, a rope to hold on to or still air behind it.
  help: Help
  routes: 'all' | readonly string[]
}

export const fleet = {
  car: {
    id: 'car', length: 4.2, width: 1.8, axle: 1.3,
    circles: [{ at: -1.15, r: .95 }, { at: 0, r: .95 }, { at: 1.15, r: .95 }],
    pace: { open: 12, ring: 8.5, tempers: [.86, .91, .96, 1.01] }, accel: 2.2,
    colours: ['#2f7f78', '#d9a13b', '#c9493b', '#e9e4d6', '#3f5f8a', '#6c4a63'],
    help: 'none', routes: 'all',
  },
} as const satisfies Record<string, VehicleType>
export type VehicleId = keyof typeof fleet
