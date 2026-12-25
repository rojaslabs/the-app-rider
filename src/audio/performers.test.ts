import { afterEach, expect, it, vi } from 'vitest'
import type { Tools } from './places'
import { performers } from './performers'

afterEach(() => { vi.restoreAllMocks() })
// Audio nodes that only count what is asked of them.
function bench() {
  const param = () => ({ value: 0, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() })
  const started: { stop: ReturnType<typeof vi.fn> }[] = []
  const node = () => { const o = { gain: param(), frequency: param(), Q: param(), playbackRate: param(), detune: param(), pan: param(), setPeriodicWave: vi.fn(), type: '', loop: false, buffer: null, connect: (to: unknown) => to, disconnect: vi.fn(), start: vi.fn(() => { started.push(o) }), stop: vi.fn() }; return o }
  const calls: number[] = [], context = { currentTime: 0, sampleRate: 44100, createGain: node, createBiquadFilter: node, createBufferSource: node, createOscillator: node, createStereoPanner: node, createPeriodicWave: () => ({}) }
  const say = (delay = 0) => { calls.push(context.currentTime + delay) }
  const tools = {
    context, out: node(), pool: { admit: () => true, add: vi.fn() }, noise: () => ({ duration: 4 }), scatter: () => ({ duration: 4 }),
    blip: (_hz: number, _gain: number, _length: number, delay?: number) => { say(delay) }, hiss: (_hz: number, _gain: number, _length: number, delay?: number) => { say(delay) },
    sing: (_path: unknown, _gain: number, _length: number, o?: { delay?: number }) => { say(o?.delay) }, strike: (_what: unknown, o?: { delay?: number }) => { say(o?.delay) },
  }
  return { tools: tools as unknown as Tools, context, calls, started }
}
const source = { id: 'o', sound: 'o', x: 0, z: 0 }
function perform(name: string, fps: number, seconds: number) {
  const stage = bench(), act = performers[name]!.begin(stage.tools)
  for (let i = 0; i < seconds * fps; i++) act.play(stage.context.currentTime = i / fps, 1, source)
  return { ...stage, act }
}

it.each(Object.keys(performers))('%s does the same at 20, 60 and 144 frames per second, and leaves nothing running', name => {
  vi.spyOn(Math, 'random').mockReturnValue(.5)
  const [slow, usual, fast] = [20, 60, 144].map(fps => perform(name, fps, 60)) as [ReturnType<typeof perform>, ReturnType<typeof perform>, ReturnType<typeof perform>]
  for (const o of [slow, fast]) expect(Math.abs(o.calls.length - usual.calls.length), `${o.calls.length} / ${usual.calls.length}`).toBeLessThanOrEqual(Math.max(10, usual.calls.length * .06))
  usual.act.end?.()
  for (const o of usual.started) expect(o.stop).toHaveBeenCalled()
  // Something to hear, one way or another.
  expect(usual.calls.length + usual.started.length).toBeGreaterThan(0)
})

it('never says the same thing twice in the same way', () => {
  for (const name of ['sparrow', 'thrush', 'whistler', 'dove', 'gull', 'cricket', 'frog', 'flock', 'boat', 'lapping']) {
    const { calls } = perform(name, 30, 120), gaps = calls.slice(1).map((at, i) => at - calls[i]!).filter(gap => gap > .7)
    expect(new Set(gaps.map(gap => gap.toFixed(1))).size, name).toBeGreaterThan(3)
  }
})

it('rings the bell of the hermitage five times and no more', () => {
  const { calls } = perform('chapel', 60, 40)
  expect(new Set(calls.map(at => at.toFixed(1))).size).toBe(5)
})
