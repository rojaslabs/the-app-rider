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
  expect(peak).toBeGreaterThan(.3)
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
  expect(street.later.loud).toBeGreaterThan(street.before.loud * 2)
  expect(meadow.later.bright).toBeLessThan(meadow.before.bright * .8)
  expect(woods.later.bright).toBeLessThan(woods.before.bright * .4)
  for (const { before, later, hole, jump, usual } of heard) {
    // Never quieter than a third of the quietest side, and no step that neither floor makes by itself.
    expect(hole).toBeGreaterThan(Math.min(before.loud, later.loud) / 3)
    expect(jump).toBeLessThan(usual * 1.5)
  }
})

test('lo mojado suena distinto en cada piso y nada chilla', async ({ page }) => {
  const heard = await measure(page, async ({ lab, args }) => {
    const { render } = await import(/* @vite-ignore */ lab) as Lab
    const work = args.flatMap(floor => [0, 1].map(async wet => {
      const { sound } = await render({ floor, speed: 5, wet }, { seconds: 2 }), s = sound.getChannelData(0)
      let sum = 0, moves = 0
      for (let i = 13230; i < s.length; i++) { sum += s[i]! ** 2; moves += (s[i]! - s[i - 1]!) ** 2 }
      return { loud: 10 * Math.log10(sum / (s.length - 13230)), bright: Math.sqrt(moves / sum) }
    }))
    return Promise.all(work)
  }, ['asphalt', 'forest', 'wood', 'grass'] as const)
  const [street, wetStreet, woods, wetWoods, pier, wetPier, grass, wetGrass] = heard
  expect(wetStreet!.bright).toBeGreaterThan(street!.bright * 2)
  expect(wetWoods!.loud).toBeLessThan(woods!.loud - 4)
  expect(wetPier!.bright).toBeGreaterThan(pier!.bright * 1.2)
  expect(wetGrass!.bright).toBeGreaterThan(grass!.bright)
  for (const { loud } of heard) {
    expect(loud).toBeGreaterThan(-45)
    expect(loud).toBeLessThan(-22)
  }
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
