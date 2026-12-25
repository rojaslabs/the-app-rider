import { expect, it } from 'vitest'
import { createAlmanac, skyAt } from './sky'

it('changes the light without jumps through the whole day, in any weather', () => {
  for (const weather of ['sunny', 'cloudy', 'rain'] as const) {
    let last = skyAt(0, weather)
    for (let hour = .05; hour <= 24.0001; hour += .05) {
      const now = skyAt(hour, weather)
      expect(Math.abs(now.keyPower - last.keyPower)).toBeLessThan(.2)
      expect(Math.abs(now.horizon.r - last.horizon.r)).toBeLessThan(.08)
      expect(now.sun.y).toBeGreaterThan(.05)
      last = now
    }
  }
})

it('warms up at sunset, darkens at night and greys out under the clouds', () => {
  const noon = skyAt(12), sunset = skyAt(18.7), night = skyAt(23)
  expect(sunset.horizon.r / sunset.horizon.b).toBeGreaterThan(2 * noon.horizon.r / noon.horizon.b)
  expect(sunset.sun.x).toBeLessThan(-.7)
  expect(night.night).toBe(1)
  expect(night.keyPower).toBeLessThan(noon.keyPower / 3)
  expect(skyAt(12, 'rain').keyPower).toBeLessThan(noon.keyPower / 3)
  expect(skyAt(12, 'rain').haze).toBeGreaterThan(noon.haze)
})

it('moves through sun, clouds and rain, wets the roads and dries them again', () => {
  const almanac = createAlmanac(9)
  const seen = new Set<string>()
  let wettest = 0
  for (let t = 0; t < 420; t += .1) {
    almanac.update(.1)
    seen.add(almanac.now.weather)
    wettest = Math.max(wettest, almanac.now.wet)
  }
  expect(seen).toEqual(new Set(['sunny', 'cloudy', 'rain']))
  expect(wettest).toBeGreaterThan(.95)
  expect(almanac.now.wet).toBeLessThan(.35)
  expect(almanac.now.hour).toBeGreaterThan(18)
})

it('keeps the hour and the weather someone picks until they are released', () => {
  const almanac = createAlmanac(9)
  almanac.setHour(18.7)
  almanac.setWeather('rain')
  for (let t = 0; t < 300; t++) almanac.update(1)
  expect(almanac.now).toMatchObject({ hour: 18.7, weather: 'rain' })
  almanac.setHour()
  almanac.setWeather()
  for (let t = 0; t < 70; t++) almanac.update(1)
  expect(almanac.now.hour).toBeGreaterThan(18.7)
  expect(almanac.now.weather).not.toBe('rain')
})

it('shows a rainbow after rain clears during the day and fades it out over time', () => {
  const almanac = createAlmanac(11)
  almanac.setHour(11)
  expect(almanac.now.rainbow).toBe(0)
  almanac.setWeather('rain')
  almanac.update(1)
  expect(almanac.now.rainbow).toBe(0)
  almanac.setWeather('sunny')
  expect(almanac.now.rainbow).toBeGreaterThan(.8)
  for (let t = 0; t < 70; t++) almanac.update(1)
  expect(almanac.now.rainbow).toBeLessThan(.05)
  // No rainbow at night.
  almanac.setHour(23)
  almanac.setWeather('rain')
  almanac.setWeather('sunny')
  expect(almanac.now.rainbow).toBe(0)
})
