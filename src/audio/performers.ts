import { icecream } from './icecream'
import type { Performer } from './places'
import { perform } from './tune'

// Everything with a place of its own that makes a sound, by name. A row more is all it takes to add one.
export const performers: Readonly<Record<string, Performer>> = {
  icecream: { full: 14, far: 92, begin: tools => ({ play: perform(icecream, tools) }) },
}
