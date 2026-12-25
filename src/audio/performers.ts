import { dove, gull, sparrow, thrush, whistler } from './birds'
import { carousel } from './carousel'
import { boat, chapel, clock, flock, harbour, mill, rides } from './landmarks'
import { icecream } from './icecream'
import { cricket, frog } from './night'
import { car } from './passing'
import type { Performer } from './places'
import { leaves, pines } from './trees'
import { applause, bandstand } from './trio'
import { perform } from './tune'
import { brook, cascade, fountain, lapping, waves } from './water'

// Everything with a place of its own that makes a sound, by name. A row more is all it takes to add one.
export const performers: Readonly<Record<string, Performer>> = {
  waves, lapping, brook, cascade, fountain,
  leaves, pines, sparrow, thrush, whistler, dove, gull, cricket, frog,
  mill, chapel, clock, boat, harbour, flock, carousel, rides, bandstand, applause,
  car, icecream: { full: 14, far: 92, begin: voices => ({ play: perform(icecream, voices) }) },
}
