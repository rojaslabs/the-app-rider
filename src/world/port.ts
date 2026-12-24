import type { Style } from './building'

// Houses of Puerto Viejo: along the water, on both sides of the street to the pier and at each end.
const north = Math.PI / 2, east = 0, west = Math.PI
export const portHomes = [
  [350, 1, north], [358, 1, north], [366, 1, north], [374, 1, north], [398, 1, north], [406, 1, north], [414, 1, north], [422, 1, north], [430, 1, north],
  [377, 13, east], [377, 21, east], [377, 29, east], [395, 13, west], [395, 21, west], [395, 29, west],
  [336.5, 14, west], [336.5, 24, west], [440, 14, east], [440, 24, east],
] as const
export const portStyles: readonly Style[] = [
  { wall: '#d9574a', trim: '#f6ead0', floors: 2, finish: 'board', awning: '#2f6f8a' },
  { wall: '#f2c14e', trim: '#4a5a68', floors: 3, finish: 'stucco', front: true },
  { wall: '#3f8fa8', trim: '#f3ecdc', floors: 2, finish: 'board', awning: '#e0a33c', front: true },
  { wall: '#f4efe2', trim: '#2f6f8a', floors: 3, finish: 'stucco', awning: '#2f6f8a' },
  { wall: '#6fae8c', trim: '#f6ead0', floors: 2, finish: 'board', front: true },
  { wall: '#ef9f8f', trim: '#6d3d3a', floors: 1, finish: 'stucco', awning: '#d9574a' },
  { wall: '#4d6272', trim: '#e6dcc3', floors: 2, finish: 'brick' },
  { wall: '#c46a42', trim: '#f3ecdc', floors: 3, finish: 'brick', awning: '#3f6f73' },
  { wall: '#f0b762', trim: '#3f5f6a', floors: 2, finish: 'board', front: true },
  { wall: '#e9e1cf', trim: '#a43e36', floors: 2, finish: 'stucco', front: true },
  { wall: '#50a79e', trim: '#f3ecdc', floors: 1, finish: 'board', awning: '#cd4236' },
  { wall: '#b5647a', trim: '#f6ead0', floors: 2, finish: 'stucco' },
  { wall: '#2f6f8a', trim: '#f2dfb6', floors: 2, finish: 'board', front: true },
  { wall: '#f6d98c', trim: '#5d4a3a', floors: 1, finish: 'stucco', awning: '#4c6b4f' },
  { wall: '#8e4a43', trim: '#e2d3b4', floors: 2, finish: 'brick', awning: '#d0a24c' },
  { wall: '#d8d2c0', trim: '#3f6f73', floors: 2, finish: 'board', front: true },
  { wall: '#d9574a', trim: '#f3ecdc', floors: 1, finish: 'board', front: true },
  { wall: '#7f9fc0', trim: '#f6ead0', floors: 2, finish: 'stucco', awning: '#cd4236' },
  { wall: '#efb46a', trim: '#5a4a5c', floors: 2, finish: 'board', front: true },
]
