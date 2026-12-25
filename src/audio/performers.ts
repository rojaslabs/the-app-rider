import { dove, gull, sparrow, thrush, whistler } from './birds'
import { carousel } from './carousel'
import { boat, chapel, flock, harbour, mill, rides } from './landmarks'
import { cricket, frog } from './night'
import { car } from './passing'
import type { Performer } from './places'
import { leaves, pines } from './trees'
import { brook, cascade, lapping, waves } from './water'

// Everything with a place of its own that makes a sound, by name. A row more is all it takes to add one.
export const performers: Readonly<Record<string, Performer>> = {
  waves, lapping, brook, cascade,
  leaves, pines, sparrow, thrush, whistler, dove, gull, cricket, frog,
  mill, chapel, boat, harbour, flock, carousel, rides,
  car,
}
