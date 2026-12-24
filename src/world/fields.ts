// Crops: centre, half extents, soil colour (linear) and what grows there.
export const fields = [
  { x: 60, z: 93, w: 9, d: 7, soil: [.36, .25, .1], crop: 'sunflower' },
  { x: 122, z: 38, w: 8, d: 11, soil: [.62, .43, .12], crop: 'wheat' },
  { x: 21, z: 86, w: 14, d: 10, soil: [.6, .42, .12], crop: 'wheat' },
  { x: -14, z: 82, w: 11, d: 9, soil: [.24, .19, .1], crop: 'lavender' },
] as const
