import type { Point } from '../core/contracts'
import { inPlot } from './plot'
import { signs, ways } from './outland'
import type { Brush } from './palette'
import type { Sketch } from './sketch'
import { stops } from './stops'
import { barriers } from './barriers'
import type { Body } from './zones'

// Anything built in the open country.
export type Site = {
  x: number, z: number
  room: number // metres around it kept free of plants
  bodies: Body[]
  near(brush: Brush): void // in full, when somebody is close
  far?(draw: Sketch, ground: (p: Point) => number): void // a few blocks, to be seen from afar
}
export const sites: readonly Site[] = [
  ...stops,
  ...barriers,
  // Road signs are drawn elsewhere, but nothing may grow in front of them.
  ...[...signs, ...ways].filter(o => !inPlot(o)).map(({ x, z }): Site => ({ x, z, room: 3.2, bodies: [], near() { /* See outskirts.ts. */ } })),
]
