// Loops of noise, all equally loud. `grain` 0 is an even hiss; towards 1 it breaks up into separate
// crackles with silence in between, the way loose stones or dry leaves sound under a tyre.
export function crackle(length: number, rate: number, grain: number, random = Math.random) {
  const samples = new Float32Array(length), even = (1 - grain) ** 1.5
  for (let i = 0; i < length; i++) samples[i] = even * (random() * 2 - 1)
  if (grain > 0) for (let k = Math.round(length / rate * (110 + 1500 * (1 - grain))); k > 0; k--) {
    // Many small ones and a few large.
    const from = Math.floor(random() * length), strength = .35 + 2.6 * random() ** 4, fade = rate * (.0007 + .0032 * random())
    for (let i = 0; i < fade * 5; i++) samples[(from + i) % length]! += grain * strength * Math.exp(-i / fade) * (random() * 2 - 1)
  }
  let power = 0
  for (const v of samples) power += v * v
  const level = .5 / Math.sqrt(power / length)
  for (let i = 0; i < length; i++) samples[i]! *= level
  return samples
}

// An endless sound through a filter, silent until somebody raises its level.
export function createLayer(context: BaseAudioContext, buffer: AudioBuffer, { shape, hz, q = .7 }: { shape: BiquadFilterType, hz: number, q?: number }, into: AudioNode) {
  const source = context.createBufferSource(), filter = context.createBiquadFilter(), level = context.createGain()
  source.buffer = buffer
  source.loop = true
  filter.type = shape
  filter.frequency.value = hz
  filter.Q.value = q
  level.gain.value = 0
  source.connect(filter).connect(level).connect(into)
  source.start(0, Math.random() * buffer.duration)
  return { source, filter, level }
}

export function createNoise(context: BaseAudioContext, seconds = 3) {
  const known = new Map<number, AudioBuffer>()
  return (grain: number) => {
    // A few steps are enough to tell them apart.
    const step = Math.round(grain * 12) / 12
    let buffer = known.get(step)
    if (!buffer) {
      buffer = context.createBuffer(1, Math.round(context.sampleRate * seconds), context.sampleRate)
      buffer.getChannelData(0).set(crackle(buffer.length, context.sampleRate, step))
      known.set(step, buffer)
    }
    return buffer
  }
}
