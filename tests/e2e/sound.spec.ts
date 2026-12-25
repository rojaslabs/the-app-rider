import { expect, test, type Page } from '@playwright/test'

// The real synthesizer over an OfflineAudioContext: the same nodes, without waiting for the clock.
type Lab = typeof import('../../src/audio/lab')
const lab = '/src/audio/lab.ts'
test.beforeEach(async ({ page }) => {
  test.setTimeout(120_000)
  // A page of the same origin that does not start the game.
  await page.route('**/quiet.html', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>.</title>' }))
  await page.goto('/quiet.html')
})
const measure = <A, R>(page: Page, work: (o: { lab: string, args: A }) => Promise<R>, args: A) => page.evaluate(work as never, { lab, args } as never) as Promise<R>

test('no satura con lluvia, tráfico y derrape a la vez, ni pasa de 24 sonidos', async ({ page }) => {
  const { peak, most, sides } = await measure(page, async ({ lab, args }) => {
    const { render } = await import(/* @vite-ignore */ lab) as Lab
    let cued = -1
    const { sound, most } = await render({ floor: 'gravel', speed: 11, wet: 1, corner: 1, skid: 1 }, {
      seconds: args.seconds, alone: false,
      more: (synth, now) => {
        synth.ambience(1, 0)
        synth.engine(1, 12, 1)
        if (Math.floor(now * 4) === cued) return
        cued = Math.floor(now * 4)
        for (const kind of ['smash', 'splash', 'honk', 'clatter', 'bell', 'gravel', 'found'] as const) synth.cue(kind, 1)
      },
    })
    let peak = 0
    for (const side of [0, 1]) for (const v of sound.getChannelData(side)) peak = Math.max(peak, Math.abs(v))
    return { peak, most, sides: sound.numberOfChannels }
  }, { seconds: 3 })
  expect(sides).toBe(2)
  // Loud enough to be a real trial, though never at the edge.
  expect(peak).toBeGreaterThan(.15)
  expect(peak).toBeLessThan(.985)
  expect(most).toBeLessThanOrEqual(24)
  expect(most).toBeGreaterThan(12)
})

test('cambiar de piso a velocidad constante cambia el sonido, sin cortes ni chasquidos', async ({ page }) => {
  const heard = await measure(page, async ({ lab, args }) => {
    const { render } = await import(/* @vite-ignore */ lab) as Lab
    return Promise.all(args.map(async ([floor, after]) => {
      const { sound } = await render({ floor, after, speed: 5, wet: 0 }, { seconds: 3 }), s = sound.getChannelData(0), r = sound.sampleRate
      // Loudness, and how fast the wave moves for its size: bright sounds move faster.
      const look = (from: number, to: number) => {
        let sum = 0, moves = 0
        for (let i = Math.round(from * r) + 1; i < to * r; i++) { sum += s[i]! ** 2; moves += (s[i]! - s[i - 1]!) ** 2 }
        return { loud: Math.sqrt(sum / (to - from) / r), bright: Math.sqrt(moves / sum) }
      }
      const jump = (from: number, to: number) => { let most = 0; for (let i = Math.round(from * r) + 1; i < to * r; i++) most = Math.max(most, Math.abs(s[i]! - s[i - 1]!)); return most }
      const around = Array.from({ length: 16 }, (_, i) => look(1.3 + i * .025, 1.325 + i * .025).loud)
      return { before: look(.4, 1.3), later: look(1.8, 2.9), hole: Math.min(...around), jump: jump(1.3, 1.75), usual: Math.max(jump(.4, 1.3), jump(1.8, 2.9)) }
    }))
  }, [['asphalt', 'gravel'], ['grass', 'sand'], ['forest', 'asphalt']] as const)
  const [street, meadow, woods] = heard as [typeof heard[0], typeof heard[0], typeof heard[0]]
  expect(street.later.bright).toBeGreaterThan(street.before.bright * 3)
  expect(meadow.later.bright).toBeLessThan(meadow.before.bright * .8)
  expect(woods.later.bright).toBeLessThan(woods.before.bright * .4)
  for (const { before, later, hole, jump, usual } of heard) {
    // Never quieter than a third of the quietest side, and no step that neither floor makes by itself.
    expect(hole).toBeGreaterThan(Math.min(before.loud, later.loud) / 3)
    expect(jump).toBeLessThan(usual * 1.5)
  }
})

test('ningún piso resulta estridente, seco o mojado, ni con lluvia encima', async ({ page }) => {
  const heard = await measure(page, async ({ lab, args }) => {
    const { render } = await import(/* @vite-ignore */ lab) as Lab
    // The ear hardly notices what is below 500 Hz: a gentle slope there comes close enough.
    const listen = (sound: AudioBuffer) => {
      const s = sound.getChannelData(0), from = 13230, keep = Math.exp(-2 * Math.PI * 500 / sound.sampleRate)
      let last = 0, ear = 0, sum = 0, moves = 0
      for (let i = 1; i < s.length; i++) {
        last = keep * (last + s[i]! - s[i - 1]!)
        if (i > from) { ear += last ** 2; sum += s[i]! ** 2; moves += (s[i]! - s[i - 1]!) ** 2 }
      }
      return { ear: 10 * Math.log10(ear / (s.length - from)), bright: Math.sqrt(moves / sum) }
    }
    const floors = await Promise.all(args.flatMap(floor => [0, 1].map(async wet => ({ floor, wet, ...listen((await render({ floor, speed: 5, wet }, { seconds: 2 })).sound) }))))
    const rain = listen((await render({ floor: 'trail', speed: 5, wet: 1 }, { seconds: 3, alone: false, more: synth => { synth.ambience(1, 0) } })).sound)
    return { floors, rain }
  }, ['asphalt', 'paving', 'trail', 'gravel', 'grass', 'forest', 'sand', 'crop:wheat', 'crop:sunflower', 'crop:lavender', 'crop:vine', 'wood', 'bridge', 'stone', 'water'] as const)
  const of = (floor: string, wet = 0) => heard.floors.find(o => o.floor === floor && o.wet === wet)!
  for (const { floor, wet, ear, bright } of heard.floors) {
    // Asphalt is almost silent; nothing may stand out far above it, nor hiss.
    expect(ear - of('asphalt').ear, `${floor} ${wet}`).toBeLessThan(12)
    expect(ear - of('asphalt').ear, `${floor} ${wet}`).toBeGreaterThan(-4)
    expect(bright, `${floor} ${wet}`).toBeLessThan(.6)
  }
  expect(of('trail').bright).toBeLessThan(.3)
  expect(of('water').bright).toBeLessThan(.3)
  // Rain changes them: water on hard floors, silence over dust and leaves.
  expect(of('asphalt', 1).bright).toBeGreaterThan(of('asphalt').bright * 1.5)
  expect(of('forest', 1).ear).toBeLessThan(of('forest').ear - 3)
  expect(of('trail', 1).ear).toBeLessThan(of('trail').ear)
  expect(heard.rain.ear - of('asphalt').ear).toBeLessThan(14)
  expect(heard.rain.bright).toBeLessThan(.6)
})

test('el panel de desarrollo se abre con la O y toca el piso elegido', async ({ page }) => {
  await page.goto('/')
  await page.waitForSelector('canvas[data-pose]')
  const panel = page.locator('.lab')
  await expect(panel).toBeHidden()
  await page.keyboard.press('o')
  await expect(panel).toBeVisible()
  await expect(panel.locator('button[data-lab]')).toHaveCount(15 + 3 + 2 + 3 + 3)
  await panel.getByRole('button', { name: 'Muelle' }).click()
  await expect(panel.getByRole('button', { name: 'Muelle' })).toHaveAttribute('aria-pressed', 'true')
  await panel.getByRole('button', { name: 'Mojado' }).click()
  await expect(panel.getByRole('button', { name: 'Mojado' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('o')
  await expect(panel).toBeHidden()
})
