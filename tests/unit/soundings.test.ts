import { expect, it } from 'vitest'
import { performers } from '../../src/audio/performers'
import { createAnimals } from '../../src/world/animals'
import { generator } from '../../src/world/growth'
import { createSoundscape } from '../../src/world/soundscape'
import { terrain } from '../../src/world/terrain'
import { createTraffic } from '../../src/world/traffic'

it('cruzando el valle de día y de noche, cada fuente tiene quien la toque y nadie suena desde lejos', () => {
  const traffic = createTraffic(4, 4, generator(3), 1), animals = createAnimals(terrain), scape = createSoundscape(traffic, animals), heard = new Set<string>()
  for (const [hour, night] of [[11.8, 0], [22, 1]] as const) for (let i = 0; i < 900; i++) {
    const t = i / 900, rider = { x: -60 + 480 * t, z: -20 + 700 * t * t, yaw: 2, speed: 8 }
    if (i % 3 === 0) traffic.update(.15, rider, night)
    scape.update(.05, i * .05, rider, { hour: hour + i * .001, night, rain: 0 })
    for (const { sound, x, z, level = 1 } of scape.sounds) {
      heard.add(sound)
      expect(performers[sound], sound).toBeDefined()
      expect(Math.hypot(x - rider.x, z - rider.z), sound).toBeLessThan(sound === 'chapel' ? 1000 : performers[sound]!.far + 12)
      expect(level).toBeGreaterThanOrEqual(0)
      expect(level).toBeLessThan(1.4)
    }
  }
  traffic.dispose()
  expect(heard.size).toBeGreaterThan(11)
}, 60_000)
