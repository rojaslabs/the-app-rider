// The instruments of the valley, made from scratch: strings that are plucked, reeds, bells and brushes.
// Times are those of the context, `m` is a MIDI note and `v` goes from 0 to 1.
export const hertz = (m: number) => 440 * 2 ** ((m - 69) / 12)
export const seeded = (seed: number) => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 }

export function createBand(context: BaseAudioContext, out: AudioNode) {
  const rate = context.sampleRate, random = seeded(77), strings = new Map<string, AudioBuffer>()
  const noise = context.createBuffer(1, rate * 2, rate), grains = noise.getChannelData(0)
  for (let i = 0; i < grains.length; i++) grains[i] = random() * 2 - 1
  // A small wooden room around them.
  const room = context.createConvolver(), echo = context.createBuffer(2, Math.ceil(rate * 1.7), rate), wet = context.createGain()
  for (let c = 0; c < 2; c++) {
    const data = echo.getChannelData(c)
    let low = 0
    for (let i = 0; i < data.length; i++) { const t = i / rate; low += (random() * 2 - 1 - low) * (.5 * Math.exp(-t * 2) + .06); data[i] = low * Math.exp(-t * 3.6) * Math.min(1, t / .012) }
  }
  room.buffer = echo
  wet.gain.value = .55
  room.connect(wet).connect(out)

  // A plucked string: a burst of noise that goes round a loop as long as its period, losing its edge.
  function string(m: number, bright: number, ring: number) {
    const name = `${m} ${bright}`, known = strings.get(name)
    if (known) return known
    const n = Math.floor(rate * Math.min(3.2, ring + .3)), buffer = context.createBuffer(1, n, rate), y = buffer.getChannelData(0), period = rate / hertz(m) - .5, loop = Math.floor(period), part = period - loop, luck = seeded(1000 + m * 17), burst = new Float32Array(loop + 2)
    let low = 0, sum = 0, peak = 0
    for (let i = 0; i < loop + 2; i++) { low += (luck() * 2 - 1 - low) * bright; burst[i] = low }
    const pick = Math.max(1, Math.floor(loop * .22)), fade = 10 ** (-3 * period / (rate * ring * 1.6))
    for (let i = 0; i < loop + 2; i++) { y[i] = burst[i]! - .8 * burst[(i + loop - pick) % loop]!; sum += y[i]! }
    for (let i = 0; i < loop + 2; i++) y[i]! -= sum / (loop + 2)
    for (let i = loop + 2; i < n; i++) y[i] = fade * .5 * ((1 - part) * (y[i - loop]! + y[i - loop - 1]!) + part * (y[i - loop - 1]! + y[i - loop - 2]!))
    for (const v of y) peak = Math.max(peak, Math.abs(v))
    for (let i = 0; i < n; i++) y[i]! *= Math.min(1, i / 40) / peak
    strings.set(name, buffer)
    return buffer
  }
  // Loudness that is held, and one that dies away.
  function hold(t: number, peak: number, attack: number, length: number, release: number) {
    const g = context.createGain(), end = t + Math.max(attack, length)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.setValueAtTime(peak, end)
    g.gain.linearRampToValueAtTime(0, end + release)
    return g
  }
  function fade(t: number, peak: number, length: number, attack = .004) {
    const g = context.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(peak * .001, t + length)
    return g
  }
  function tone(shape: OscillatorType | PeriodicWave, frequency: number, t: number, end: number) {
    const o = context.createOscillator()
    if (typeof shape === 'string') o.type = shape as OscillatorType
    else o.setPeriodicWave(shape)
    o.frequency.setValueAtTime(frequency, t)
    o.start(t)
    o.stop(end)
    return o
  }
  function filter(type: BiquadFilterType, frequency: number, q = .7) {
    const f = context.createBiquadFilter()
    f.type = type
    f.frequency.value = frequency
    f.Q.value = q
    return f
  }
  function waver(o: OscillatorNode, frequency: number, t: number, end: number, speed: number, share: number, late: number) {
    const depth = context.createGain()
    depth.gain.setValueAtTime(0, t)
    depth.gain.linearRampToValueAtTime(frequency * share, t + late)
    tone('sine', speed, t, end).connect(depth).connect(o.frequency)
  }
  function pluck(m: number, t: number, length: number, v: number, to: AudioNode, bright: number, ring: number, tail = .35) {
    const source = context.createBufferSource(), g = context.createGain()
    source.buffer = string(m, bright, ring)
    g.gain.setValueAtTime(v, t)
    g.gain.setValueAtTime(v, t + length)
    g.gain.exponentialRampToValueAtTime(v * .001, t + length + tail)
    source.connect(g)
    source.start(t)
    source.stop(t + length + tail + .05)
    g.connect(to)
  }
  function hush(t: number, v: number, length: number, frequency: number, to: AudioNode, q = .8) {
    const source = context.createBufferSource(), g = context.createGain()
    source.buffer = noise
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + length * .3)
    g.gain.exponentialRampToValueAtTime(v * .002, t + length)
    source.connect(filter('bandpass', frequency, q)).connect(g).connect(to)
    source.start(t, random() * 1.5)
    source.stop(t + length + .02)
  }
  const reed = context.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .04, .42, .04, .17, .03, .07, .02]))

  return {
    room, hush,
    guitar(m: number, t: number, length: number, v: number, to: AudioNode) {
      const body = filter('peaking', 190, 1)
      body.gain.value = 4
      body.connect(to)
      pluck(m, t, length, v * .3, body, .42, 2.2)
    },
    // Felt more than heard: a dull string with little of its lowest note.
    bass(m: number, t: number, length: number, v: number, to: AudioNode) {
      const thin = filter('highpass', 62, .6)
      thin.connect(to)
      pluck(m, t, Math.min(length, 1), v * .15, thin, .11, 1.2, .22)
      const g = fade(t, v * .045, Math.min(1, length + .15), .02)
      tone('sine', hertz(m), t, t + 1.2).connect(g).connect(thin)
    },
    whistle(m: number, t: number, length: number, v: number, to: AudioNode) {
      const f = hertz(m), end = t + length + .12, o = tone('sine', f * .975, t, end), g = hold(t, v * .095, .05, length - .04, .1), second = context.createGain(), air = context.createGain(), breath = context.createBufferSource()
      o.frequency.linearRampToValueAtTime(f, t + .07)
      waver(o, f, t, end, 5.4, .007, .45)
      second.gain.value = .07
      air.gain.value = .35
      o.connect(g)
      tone('sine', f * 2, t, end).connect(second).connect(g)
      breath.buffer = noise
      breath.loop = true
      breath.connect(filter('bandpass', f, 9)).connect(air).connect(g)
      breath.start(t)
      breath.stop(end)
      g.connect(to)
    },
    clarinet(m: number, t: number, length: number, v: number, to: AudioNode) {
      const f = hertz(m), end = t + length + .1, o = tone(reed, f, t, end)
      waver(o, f, t, end, 5, .004, .5)
      o.connect(filter('lowpass', 2100)).connect(hold(t, v * .1, .045, length - .05, .08)).connect(to)
    },
    accordion(notes: readonly number[], t: number, length: number, v: number, to: AudioNode, attack = .07) {
      const soft = filter('lowpass', 1500, .5), third = context.createGain()
      third.gain.value = .35
      third.connect(soft)
      for (const m of notes) for (const [cents, shape] of [[-7, 'sawtooth'], [6, 'sawtooth'], [0, 'square']] as const) tone(shape, hertz(m) * 2 ** (cents / 1200), t, t + length + .2).connect(shape === 'square' ? third : soft)
      soft.connect(hold(t, v * .03, attack, length - .05, .12)).connect(to)
    },
    bell(m: number, t: number, v: number, to: AudioNode) {
      for (const [k, share, length] of [[1, 1, 1.5], [2.76, .28, .5], [5.4, .1, .18]] as const) tone('sine', hertz(m) * k, t, t + length + .05).connect(fade(t, v * .07 * share, length)).connect(to)
    },
    kalimba(m: number, t: number, v: number, to: AudioNode) {
      for (const [k, share, length] of [[1, 1, 1.1], [2, .16, .5], [5.8, .1, .09]] as const) tone('sine', hertz(m) * k, t, t + length + .05).connect(fade(t, v * .15 * share, length)).connect(to)
    },
    piano(m: number, t: number, length: number, v: number, to: AudioNode) {
      const f = hertz(m), end = t + length + 1.2, o = tone('sine', f, t, end), bite = context.createGain(), g = context.createGain()
      bite.gain.setValueAtTime(f * 1.5 * v, t)
      bite.gain.exponentialRampToValueAtTime(f * .12, t + .7)
      tone('sine', f, t, end).connect(bite).connect(o.frequency)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(v * .085, t + .006)
      g.gain.exponentialRampToValueAtTime(v * .028, t + Math.max(.3, length))
      g.gain.exponentialRampToValueAtTime(.0001, end)
      o.connect(g).connect(to)
    },
    pad(notes: readonly number[], t: number, length: number, v: number, to: AudioNode) {
      const soft = filter('lowpass', 850, .4)
      for (const m of notes) for (const cents of [-6, 6]) tone('triangle', hertz(m) * 2 ** (cents / 1200), t, t + length + 1.4).connect(soft)
      soft.connect(hold(t, v * .022, 1.1, length - .2, 1.3)).connect(to)
    },
    thud(t: number, v: number, to: AudioNode) {
      const o = tone('sine', 95, t, t + .3)
      o.frequency.exponentialRampToValueAtTime(52, t + .09)
      o.connect(fade(t, v * .16, .24)).connect(to)
    },
    // A stick across the rim of a drum.
    rim(t: number, v: number, to: AudioNode) {
      tone('sine', 820, t, t + .06).connect(fade(t, v * .05, .05, .001)).connect(to)
      hush(t, v * .05, .035, 2100, to, 1.6)
    },
  }
}
export type Band = ReturnType<typeof createBand>
