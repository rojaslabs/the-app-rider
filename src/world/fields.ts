// Crops: centre, half extents, soil colour (linear) and what grows there.
export const fields = [
  { x: 60, z: 93, w: 9, d: 7, soil: [.36, .25, .1], crop: 'sunflower' },
  { x: 122, z: 38, w: 8, d: 11, soil: [.62, .43, .12], crop: 'wheat' },
  { x: 21, z: 86, w: 14, d: 10, soil: [.6, .42, .12], crop: 'wheat' },
  { x: -14, z: 82, w: 11, d: 9, soil: [.24, .19, .1], crop: 'lavender' },
] as const

// Farmland of the open country. Rows of vines, cereal and flowers between the roads of the plain.
export const farmland = [
  { x: 146, z: 262, w: 30, d: 20, soil: [.62, .43, .12], crop: 'wheat' },
  { x: 204, z: 262, w: 17, d: 22, soil: [.24, .19, .1], crop: 'lavender' },
  { x: 132, z: 342, w: 27, d: 26, soil: [.36, .25, .1], crop: 'sunflower' },
  { x: 188, z: 350, w: 22, d: 34, soil: [.62, .43, .12], crop: 'wheat' },
  { x: 288, z: 360, w: 34, d: 27, soil: [.33, .26, .13], crop: 'vine' },
  { x: 366, z: 362, w: 32, d: 27, soil: [.6, .42, .12], crop: 'wheat' },
  // Behind the winery and to its south: its yard and its door stay clear.
  { x: 300, z: 430, w: 26, d: 30, soil: [.33, .26, .13], crop: 'vine' },
  { x: 263, z: 441, w: 10, d: 19, soil: [.33, .26, .13], crop: 'vine' },
  { x: 366, z: 428, w: 24, d: 28, soil: [.24, .19, .1], crop: 'lavender' },
  { x: 140, z: 420, w: 34, d: 34, soil: [.33, .26, .13], crop: 'vine' },
  { x: 150, z: 540, w: 32, d: 38, soil: [.62, .43, .12], crop: 'wheat' },
  { x: 312, z: 520, w: 36, d: 38, soil: [.36, .25, .1], crop: 'sunflower' },
  { x: 160, z: 650, w: 40, d: 44, soil: [.33, .26, .13], crop: 'vine' },
  { x: 322, z: 640, w: 36, d: 38, soil: [.62, .43, .12], crop: 'wheat' },
  { x: 14, z: 640, w: 32, d: 36, soil: [.24, .19, .1], crop: 'lavender' },
  { x: 14, z: 560, w: 26, d: 26, soil: [.62, .43, .12], crop: 'wheat' },
  { x: 322, z: 180, w: 40, d: 34, soil: [.62, .43, .12], crop: 'wheat' },
  { x: 396, z: 176, w: 24, d: 34, soil: [.36, .25, .1], crop: 'sunflower' },
  { x: 316, z: 262, w: 36, d: 26, soil: [.33, .26, .13], crop: 'vine' },
  { x: 190, z: 150, w: 32, d: 36, soil: [.6, .42, .12], crop: 'wheat' },
] as const
export type Field = (typeof fields)[number] | (typeof farmland)[number]

// Fields by squares of 64 m: the land asks for them at every metre.
const cell = 64, squares = new Map<number, Field[]>(), square = (i: number, j: number) => (i + 500) * 1000 + j + 500
for (const f of [...fields, ...farmland])
  for (let i = Math.floor((f.x - 1.6 * f.w) / cell); i <= Math.floor((f.x + 1.6 * f.w) / cell); i++)
    for (let j = Math.floor((f.z - 1.6 * f.d) / cell); j <= Math.floor((f.z + 1.6 * f.d) / cell); j++) {
      const list = squares.get(square(i, j))
      if (list) list.push(f)
      else squares.set(square(i, j), [f])
    }
const none: readonly Field[] = []
export const fieldsNear = (x: number, z: number) => squares.get(square(Math.floor(x / cell), Math.floor(z / cell))) ?? none
