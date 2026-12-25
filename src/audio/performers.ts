import type { Performer } from './places'
import { applause, bandstand } from './trio'

// Everything with a place of its own that makes a sound, by name. A row more is all it takes to add one.
export const performers: Readonly<Record<string, Performer>> = {
  bandstand,
  applause,
}
