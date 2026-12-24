import type { Point } from '../core/contracts'

// The square around the villa and its ring road. The open country is laid out around it.
export const plot = { west: -114, north: -42, size: 64, columns: 4, rows: 3 }
export const inPlot = ({ x, z }: Point) => x >= plot.west && x < plot.west + plot.columns * plot.size && z < plot.north + plot.rows * plot.size
