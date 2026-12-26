import type { Player } from './player'
import type { SongId } from './songs'

// What the rider is living through, for whoever picks the music.
export type Scene = {
  hour: number, night: number, rain: number // the hour from 0 to 24, and the rest from 0 to 1
  speed: number // m/s
  orders: number // deliveries made
  party: number // metres to the nearest place where people dance
  altitude?: number
  forest?: boolean
}

const parties = 220 // metres from which a party calls for the waltz
const gallop = 8 // m/s at which every instrument plays
// Seconds. Songs come and go, so that the valley can be heard as well.
const first = 5, fair = 110, brief = 45, rest = [35, 75] as const, soon = [12, 25] as const
// What to play instead when the same moment goes on after its song.
const other: Record<SongId, SongId> = { return: 'waltz', bossa: 'return', dusk: 'bossa', lamps: 'dusk', rain: 'lamps', waltz: 'bossa' }

// The song of each moment. `now` is the one before, so that a drizzle does not change its mind.
export function songFor({ hour, rain, party, altitude = 0, forest }: Scene, now?: SongId): SongId {
  if (rain > (now === 'rain' ? .12 : .4)) return 'rain'
  if (party < parties * (now === 'waltz' ? 1.2 : 1)) return 'waltz'
  if (forest || altitude > (now === 'waltz' ? 38 : 45)) return 'waltz'
  return hour < 6 || hour >= 20.5 ? 'lamps' : hour < 11 ? 'return' : hour < 17 ? 'bossa' : 'dusk'
}

// Picks a song for each moment, lets it end in its own time and leaves some silence after it.
export function createDirector(player: Pick<Player, 'start' | 'finish' | 'feed' | 'follow' | 'playing' | 'ending'>, chance: () => number = Math.random) {
  let wait: number = first, age = 0, pace = 0, told = 1, moment: SongId | undefined, last: SongId | undefined, treat = false, tasting = 0
  const between = ([from, to]: readonly [number, number]) => from + (to - from) * chance()
  return {
    // `alone` is false while others play close by: their music comes first.
    update(dt: number, scene: Scene, alone = true) {
      pace += (Math.min(1, Math.abs(scene.speed) / gallop) - pace) * (1 - Math.exp(-dt / 2))
      told += dt
      if (told > .25) { told = 0; player.follow({ pace: tasting > 0 ? 1 : pace, orders: scene.orders, night: scene.night }) }
      tasting -= dt
      const next = songFor(scene, moment), turned = next !== moment
      moment = next
      if (player.playing) {
        age += dt
        // Its moment has passed, or it has been playing long enough.
        const passed = last !== moment && last !== other[moment]
        if (!player.ending && age > (passed ? brief : fair)) {
          player.finish()
          wait = between(passed ? soon : rest)
        }
      } else if (alone) {
        // A new moment does not wait for the whole silence.
        if (turned) wait = Math.min(wait, between(soon))
        wait -= dt
        if (wait <= 0) {
          last = treat && last !== 'waltz' ? 'waltz' : last === moment ? other[moment] : moment
          treat = false
          age = 0
          player.start(last)
        }
      }
      player.feed()
    },
    // Something to celebrate: what comes next is the waltz, and soon.
    cheer() { treat = true; wait = Math.min(wait, 3) },
    // A few bars to choose the volume by, when nothing is playing.
    taste() {
      if (player.playing) return
      last = moment ?? 'return'
      wait = between(soon)
      tasting = 6
      player.follow({ pace: 1, orders: 9, night: 0 })
      player.start(last, .05)
      player.finish(2)
    },
  }
}
