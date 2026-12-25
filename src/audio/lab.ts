import type { DriveFeedback, Footing, GameState } from '../core/contracts'
import { floorNames, labTexts } from '../data/sound'
import { floorKeys, type FloorKey } from './floors'
import { createSynth, type Part } from './synth'

// Only while developing: hears a floor without going there, live or written to a file.
export type Trial = {
  floor: FloorKey, speed: number, wet: number, corner?: number, skid?: number, braking?: boolean, after?: FloorKey
  more?: (now: number) => Partial<DriveFeedback> // anything else the ride may have to say
}
const footing = (key: FloorKey): Footing => {
  const [floor, crop] = key.split(':') as [Footing['floor'], Footing['crop']]
  return { floor, ...(crop ? { crop } : {}), ...(floor === 'water' ? { depth: .22 } : {}) }
}
const state = (speed: number, yaw = 0): GameState => ({ pose: { x: 0, z: 0, yaw, speed }, mission: { phase: 'idle' }, completed: [], results: {} })
// Pedalling keeps the freewheel quiet, so that only the ground is heard.
const feel = ({ floor, corner = 0, skid = 0, braking = false, more }: Trial, travelled: number, rear = floor, now = 0): DriveFeedback => ({
  effort: .02, braking, floor: { front: footing(floor), rear: footing(rear) }, travelled, corner, ...(skid ? { skid } : {}), ...more?.(now),
})

// The same synthesizer over a clock that does not wait. With `after`, the floor changes halfway through.
export async function render(trial: Trial, { seconds = 4, fps = 60, rate = 44100, alone = 'ground', more }: {
  seconds?: number, fps?: number, rate?: number, alone?: Part | false, more?: (synth: ReturnType<typeof createSynth>, now: number) => void
} = {}) {
  const context = new OfflineAudioContext(2, Math.round(seconds * rate), rate), synth = createSynth(context), counts: number[] = []
  if (alone) synth.solo(alone)
  const frame = (i: number) => {
    const now = i / fps, travelled = now * trial.speed, change = seconds / 2 * trial.speed
    const front = trial.after && travelled + .59 > change ? trial.after : trial.floor, rear = trial.after && travelled - .59 > change ? trial.after : trial.floor
    synth.update(state(trial.speed, trial.corner ? now * trial.corner : 0), feel({ ...trial, floor: front }, travelled, rear, now), trial.wet)
    more?.(synth, now)
    counts.push(synth.pool.playing(context.currentTime))
  }
  frame(0)
  for (let i = 1; i < seconds * fps; i++) void context.suspend(i / fps).then(() => { frame(i); return context.resume() })
  return { sound: await context.startRendering(), most: Math.max(...counts) }
}

export function toWav(sound: AudioBuffer) {
  const { length, numberOfChannels: channels, sampleRate } = sound, bytes = new DataView(new ArrayBuffer(44 + length * channels * 2))
  const text = (at: number, value: string) => [...value].forEach((c, i) => bytes.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'); bytes.setUint32(4, 36 + length * channels * 2, true); text(8, 'WAVEfmt '); bytes.setUint32(16, 16, true); bytes.setUint16(20, 1, true)
  bytes.setUint16(22, channels, true); bytes.setUint32(24, sampleRate, true); bytes.setUint32(28, sampleRate * channels * 2, true); bytes.setUint16(32, channels * 2, true); bytes.setUint16(34, 16, true)
  text(36, 'data'); bytes.setUint32(40, length * channels * 2, true)
  const data = Array.from({ length: channels }, (_, c) => sound.getChannelData(c))
  for (let i = 0; i < length; i++) data.forEach((o, c) => bytes.setInt16(44 + (i * channels + c) * 2, Math.max(-1, Math.min(1, o[i]!)) * 32767, true))
  return new Blob([bytes], { type: 'audio/wav' })
}

// A panel with every floor at 2, 5 and 10 m/s, dry and wet.
export function createLab(host: HTMLElement) {
  const root = document.createElement('div'), choice = { speed: 5, wet: 0, corner: 0, skid: 0, braking: false }
  let floor: FloorKey | undefined, travelled = 0
  root.className = 'lab'
  root.hidden = true
  root.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:9;width:330px;padding:14px;background:#12343b;color:#fff1cf;font:14px/1.4 system-ui;border-radius:14px;box-shadow:0 6px 24px #0006;pointer-events:auto'
  const button = (act: string, label: string, on: boolean) => `<button data-lab="${act}" aria-pressed="${on}" style="margin:2px;padding:6px 9px;border:0;border-radius:8px;cursor:pointer;font:inherit;background:${on ? '#ffbf5c' : '#24555c'};color:${on ? '#12343b' : '#fff1cf'}">${label}</button>`
  function draw() {
    root.innerHTML = `<b>${labTexts.title}</b><div style="margin:8px 0">${floorKeys.map(key => button(key, floorNames[key], floor === key)).join('')}</div>
      <div>${labTexts.speed} ${[2, 5, 10].map(v => button(`v${v}`, `${v} m/s`, choice.speed === v)).join('')}</div>
      <div>${button('dry', labTexts.dry, !choice.wet)}${button('wet', labTexts.wet, !!choice.wet)}</div>
      <div>${button('corner', labTexts.turn, !!choice.corner)}${button('brake', labTexts.brake, choice.braking)}${button('skid', labTexts.skid, !!choice.skid)}</div>
      <div>${button('stop', labTexts.stop, false)}${button('save', labTexts.save, false)}${button('close', labTexts.close, false)}</div><small>${labTexts.help}</small>`
  }
  const toggle = () => { root.hidden = !root.hidden; floor = undefined; draw() }
  root.onclick = event => {
    const act = (event.target as Element).closest<HTMLElement>('[data-lab]')?.dataset.lab
    if (!act) return
    if (act === 'close') { toggle(); return }
    if (act === 'stop') floor = undefined
    else if (act === 'dry' || act === 'wet') choice.wet = act === 'wet' ? 1 : 0
    else if (act === 'corner') choice.corner = choice.corner ? 0 : 1
    else if (act === 'brake') choice.braking = !choice.braking
    else if (act === 'skid') choice.skid = choice.skid ? 0 : 1
    else if (act === 'save') {
      if (floor) void render({ floor, ...choice }).then(({ sound }) => {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(toWav(sound))
        link.download = `${floor!.replace(':', '-')}-${choice.speed}-${choice.wet ? labTexts.wet : labTexts.dry}.wav`.toLowerCase()
        link.click()
        URL.revokeObjectURL(link.href)
      })
    } else if (/^v\d/.test(act)) choice.speed = Number(act.slice(1))
    else floor = act as FloorKey
    draw()
  }
  window.addEventListener('keydown', event => { if (event.code === 'KeyO' && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) toggle() })
  draw()
  host.append(root)
  return {
    // What the audio should hear instead of the ride, while something is being tried out.
    hear(dt: number) {
      if (!floor) return
      travelled += choice.speed * dt
      return { state: state(choice.speed), feedback: feel({ floor, ...choice }, travelled), wet: choice.wet }
    },
  }
}
