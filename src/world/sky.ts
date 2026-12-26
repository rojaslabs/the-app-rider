import { Color, Vector3 } from 'three'

export type Weather = 'sunny' | 'cloudy' | 'rain'
// Everything the light depends on, for one hour of the day and one state of the weather.
export type Sky = {
  sun: Vector3 // towards the sun, or the moon after dark
  horizon: Color, zenith: Color, glow: Color, mist: Color
  light: Color, shade: Color // tint of lit and shaded distant surfaces
  key: Color, keyPower: number // directional light
  above: Color, below: Color, fillPower: number // hemisphere light
  cover: number, haze: number, rain: number, night: number // 0..1
}
type Tones = {
  horizon: string, zenith: string, glow: string, mist: string, light: string, shade: string
  key: string, above: string, below: string, keyPower: number, fillPower: number, night: number, haze: number
}

const night: Tones = {
  horizon: '#1d2f52', zenith: '#050b1e', glow: '#1c2b4a', mist: '#1b2a45', light: '#33476b', shade: '#141f38',
  key: '#9db9ef', above: '#6f8fd0', below: '#39456a', keyPower: .95, fillPower: 1.25, night: 1, haze: .3,
}
const noon: Tones = {
  horizon: '#d3e8f0', zenith: '#1f7fcb', glow: '#fff0cf', mist: '#cfe3ec', light: '#ffffff', shade: '#c3d3e6',
  key: '#fff0d2', above: '#b5d2ff', below: '#c9b394', keyPower: 3.5, fillPower: 1.5, night: 0, haze: .1,
}
const morning: Tones = {
  horizon: '#ffe3bd', zenith: '#2a8bd0', glow: '#ffd29a', mist: '#fbdfc0', light: '#fff3dc', shade: '#bccfe4',
  key: '#ffdfa4', above: '#acc6fc', below: '#dfada0', keyPower: 3.5, fillPower: 1.5, night: 0, haze: .13,
}
const golden: Tones = {
  horizon: '#ffb870', zenith: '#467ec2', glow: '#ffa44a', mist: '#f6b984', light: '#ffd49e', shade: '#a4a0c4',
  key: '#ffab56', above: '#b4b2ea', below: '#e0937c', keyPower: 3.7, fillPower: 1.7, night: 0, haze: .18,
}
const sunset: Tones = {
  horizon: '#ff7f4a', zenith: '#4b4a92', glow: '#ff5f33', mist: '#d9786a', light: '#ff9c78', shade: '#65598f',
  key: '#ff7a3d', above: '#cdb2d8', below: '#d98f78', keyPower: 3.5, fillPower: 2.2, night: .16, haze: .23,
}
const pink: Tones = {
  horizon: '#ff92b4', zenith: '#55529e', glow: '#ff729e', mist: '#e59cb8', light: '#ffb8ce', shade: '#6c5a94',
  key: '#ff98b6', above: '#d6a8de', below: '#c8889e', keyPower: 2.1, fillPower: 2.05, night: .34, haze: .26,
}
const blueHour: Tones = {
  horizon: '#3f6cc0', zenith: '#11255e', glow: '#5484db', mist: '#315494', light: '#5d86cc', shade: '#1c2d5c',
  key: '#80aaf2', above: '#4f7acc', below: '#324a7d', keyPower: .95, fillPower: 1.65, night: .74, haze: .28,
}
const dawn: Tones = {
  horizon: '#ffae8c', zenith: '#4067a8', glow: '#ff9a72', mist: '#e0a796', light: '#ffc9ae', shade: '#7f86b2',
  key: '#ffab7c', above: '#9aa7dc', below: '#b98484', keyPower: 1.9, fillPower: 1.15, night: .25, haze: .3,
}
const track: readonly (readonly [hour: number, tones: Tones])[] = [
  [0, night], [5, night], [6.4, dawn], [8.2, morning], [11.5, noon], [14.5, noon], [17.4, golden],
  [18.55, sunset], [19.2, pink], [20.15, blueHour], [21.1, night], [24, night],
]

const smooth = (t: number) => t * t * (3 - 2 * t)
const weathers = {
  sunny: { cover: 0, rain: 0 }, cloudy: { cover: .82, rain: 0 }, rain: { cover: 1, rain: 1 },
}
export type Front = { cover: number, rain: number }
export const front = (weather: Weather): Front => weathers[weather]
export const wrapHour = (hour: number) => hour < 0 ? hour % 24 + 24 : hour % 24

// The sun rises east at 6, crosses south at 12:30 and sets west at 19; the moon takes the night.
function heading(hour: number, isNight: boolean) {
  const t = isNight ? wrapHour(hour - 19.4) / 11 : (hour - 6) / 13
  const angle = Math.PI * Math.min(1, Math.max(0, t))
  return new Vector3(Math.cos(angle) * .95, Math.max(.17, Math.sin(angle) * (isNight ? .8 : .86)), .42 + .1 * Math.sin(angle)).normalize()
}

export function skyAt(clock: number, weather: Weather | Front = 'sunny'): Sky {
  const hour = wrapHour(clock)
  const { cover, rain } = typeof weather === 'string' ? front(weather) : weather
  const next = track.findIndex(([at]) => at > hour), [from, a] = track[next - 1]!, [to, b] = track[next]!
  const t = smooth((hour - from) / (to - from))
  const number = (key: 'keyPower' | 'fillPower' | 'night' | 'haze') => a[key] + (b[key] - a[key]) * t
  const dark = number('night')
  // Clouds wash the colour out, and rain darkens what is left.
  const paint = (key: 'horizon' | 'zenith' | 'glow' | 'mist' | 'light' | 'shade' | 'key' | 'above' | 'below', washed: number) => {
    const color = new Color(a[key]).lerp(new Color(b[key]), t)
    const { r, g, b: blue } = color
    const grey = r * .3 + g * .59 + blue * .11
    return color.lerp(new Color(grey * .94, grey * .99, grey * 1.07), cover * washed).multiplyScalar(1 - cover * washed * (.16 + .2 * rain))
  }
  const horizon = paint('horizon', .8), zenith = paint('zenith', .3), mist = paint('mist', .82)
  zenith.lerp(mist, cover * .55)
  return {
    sun: heading(hour, hour < 5.6 || hour > 19.6), horizon, zenith, mist,
    glow: paint('glow', .9), light: paint('light', .7), shade: paint('shade', .7),
    key: paint('key', .75), keyPower: number('keyPower') * (1 - .74 * cover - .1 * rain),
    above: paint('above', .6), below: paint('below', .6), fillPower: number('fillPower') * (1 + .34 * cover - .2 * rain),
    cover, rain, night: Math.min(1, dark + .16 * rain * (1 - dark)), haze: Math.min(1, number('haze') + .12 * cover + .3 * rain),
  }
}

// Clock and weather that move on their own unless someone fixes them.
export type Almanac = { hour: number, weather: Weather, front: Front, wet: number, rainbow: number }
const order: readonly Weather[] = ['sunny', 'cloudy', 'rain', 'cloudy']
export const dayMinutes = 14

export function createAlmanac(hour = 9.5) {
  let step = 0, left = 150
  let chosen: Weather | undefined
  let still = false
  let afterRain = 0
  const now: Almanac = { hour, weather: 'sunny', front: { ...front('sunny') }, wet: 0, rainbow: 0 }
  function settle(rate: number) {
    const goal = front(now.weather)
    now.front.cover += (goal.cover - now.front.cover) * rate
    // Rain waits for the clouds to arrive.
    const falling = goal.rain * Math.max(0, now.front.cover - .8) / .2
    now.front.rain += (falling - now.front.rain) * rate
  }
  const daylight = () => Math.max(0, 1 - skyAt(now.hour, now.front).night * 1.45)
  return {
    now,
    get chosen() { return chosen },
    get still() { return still },
    update(dt: number) {
      // Nights go by twice as fast.
      const pace = now.hour > 20.5 || now.hour < 5 ? 2 : 1
      if (!still) now.hour = wrapHour(now.hour + dt * pace * 24 / (dayMinutes * 60))
      if (!chosen && (left -= dt) <= 0) {
        step = (step + 1) % order.length
        now.weather = order[step]!
        left = now.weather === 'rain' ? 75 : now.weather === 'sunny' ? 170 : 60
      }
      settle(1 - Math.exp(-dt / 4))
      const soaked = now.front.rain - now.wet
      now.wet = Math.min(1, Math.max(0, now.wet + soaked * (1 - Math.exp(-dt / (soaked > 0 ? 7 : 28)))))
      // A rainbow blooms once a shower eases while sunlight shines through the lingering moisture.
      if (now.front.rain > .25) afterRain = Math.min(1, afterRain + dt / 4)
      else afterRain = Math.max(0, afterRain - dt / 55)
      const clearing = Math.max(0, 1 - now.front.rain * 1.35)
      const target = afterRain * clearing * daylight()
      now.rainbow += (target - now.rainbow) * (1 - Math.exp(-dt / 3.5))
    },
    // Undefined hands the clock or the weather back to nature.
    setHour(value?: number) {
      still = value !== undefined
      if (value !== undefined) now.hour = wrapHour(value)
    },
    setWeather(value?: Weather) {
      const wasRain = now.weather === 'rain' || now.front.rain > .25
      chosen = value
      // Picked by hand it shows at once; on its own it always drifts in.
      if (value) {
        now.weather = value
        Object.assign(now.front, front(value))
        now.wet = now.front.rain
        if (value === 'rain') {
          afterRain = 1
          now.rainbow = 0
        } else if (wasRain) {
          afterRain = 1
          now.rainbow = daylight() * (value === 'sunny' ? .95 : .78)
        }
      }
      else { step = order.indexOf(now.weather); left = 60 }
    },
  }
}
