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

test('no satura con lluvia, tráfico y derrape a la vez a todo volumen, ni pasa de 24 sonidos', async ({ page }) => {
  const { peak, most, sides } = await measure(page, async ({ lab, args }) => {
    const { render } = await import(/* @vite-ignore */ lab) as Lab
    let cued = -1
    // Everything a place could have around at once, and then some.
    const around = ['waves', 'waves', 'lapping', 'brook', 'cascade', 'leaves', 'leaves', 'pines', 'sparrow', 'thrush', 'gull', 'cricket', 'cricket', 'frog', 'mill', 'chapel', 'boat', 'harbour', 'flock', 'carousel', 'rides', 'car', 'car', 'car']
      .map((sound, i) => ({ id: sound + i, sound, x: 3 * Math.sin(i), z: 3 * Math.cos(i) }))
    const { sound, most } = await render({ floor: 'gravel', speed: 11, wet: 1, corner: 1, skid: 1 }, {
      seconds: args.seconds, alone: false,
      more: (synth, now) => {
        if (!now) synth.volume({ effects: 1, ambience: 1, music: 1 })
        synth.ambience({ rain: 1, trees: 1, wood: 1, water: 1 })
        synth.surround({ x: 0, z: 0, yaw: 0 }, around)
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
    const rain = listen((await render({ floor: 'trail', speed: 5, wet: 1 }, { seconds: 3, alone: false, more: synth => { synth.ambience({ rain: 1 }) } })).sound)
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

test('la bicicleta suena suave: cadena, piñón, viento, freno y carga', async ({ page }) => {
  const heard = await measure(page, async ({ lab }) => {
    const { render } = await import(/* @vite-ignore */ lab) as Lab
    const listen = (sound: AudioBuffer, side = 0, until = 2) => {
      const s = sound.getChannelData(side), from = 13230, to = until * sound.sampleRate, keep = Math.exp(-2 * Math.PI * 500 / sound.sampleRate)
      let last = 0, ear = 0
      for (let i = 1; i < to; i++) { last = keep * (last + s[i]! - s[i - 1]!); if (i > from) ear += last ** 2 }
      return 10 * Math.log10(ear / (to - from) + 1e-12)
    }
    type Trial = Parameters<typeof render>[0]
    const ride = async (trial: Partial<Trial>, side = 0, until = 2) => listen((await render({ floor: 'trail', speed: 5, wet: 0, ...trial }, { seconds: 2, alone: 'bike' })).sound, side, until)
    const beat = (now: number) => Math.floor(now * 60 + .5) % 40 === 30
    return {
      trail: listen((await render({ floor: 'trail', speed: 5, wet: 0 }, { seconds: 2 })).sound),
      still: await ride({ speed: 0 }), pedal: await ride({ more: () => ({ effort: .8 }) }), coast: await ride({ more: () => ({ effort: 0 }) }),
      fast: await ride({ speed: 10, more: () => ({ effort: 0 }) }), left: await ride({ speed: 10, corner: 1, more: () => ({ effort: 0 }) }), right: await ride({ speed: 10, corner: 1, more: () => ({ effort: 0 }) }, 1),
      brake: await ride({ braking: true }), squeal: await ride({ speed: 8, wet: 1, more: now => ({ braking: now > .35 }) }, 0, .7), dry: await ride({ speed: 8, more: now => ({ braking: now > .35 }) }, 0, .7),
      bumps: await ride({ speed: 1, more: now => ({ effort: 0, bump: beat(now) ? .8 : 0 }) }), box: await ride({ speed: 1, more: now => ({ effort: 0, load: 'wide', bump: beat(now) ? .8 : 0 }) }),
    }
  }, 0)
  expect(heard.still).toBeLessThan(-80)
  expect(heard.pedal).toBeGreaterThan(heard.coast + 4)
  expect(heard.fast).toBeGreaterThan(heard.coast + 6)
  // Turning right, the wind comes from the left.
  expect(heard.left).toBeGreaterThan(heard.right + 3)
  expect(heard.squeal).toBeGreaterThan(heard.dry + 3)
  expect(heard.box).toBeGreaterThan(heard.bumps + 6)
  // None of it stands out over the tyres.
  for (const [name, loud] of Object.entries(heard)) if (name !== 'squeal') expect(loud, name).toBeLessThanOrEqual(heard.trail)
  expect(heard.squeal).toBeLessThan(heard.trail + 3)
})

test('el ambiente llega suave, más lejos se oye menos, y se duerme sin corte al pausar', async ({ page }) => {
  const heard = await measure(page, async ({ lab }) => {
    const { render } = await import(/* @vite-ignore */ lab) as Lab
    const { performers } = await import(/* @vite-ignore */ '/src/audio/performers.ts' as string) as typeof import('../../src/audio/performers')
    const loud = (sound: AudioBuffer, from = 0, to = sound.duration) => {
      let sum = 0
      const keep = Math.exp(-2 * Math.PI * 500 / sound.sampleRate)
      for (const side of [0, 1]) {
        const s = sound.getChannelData(side)
        let last = 0
        for (let i = Math.round(from * sound.sampleRate) + 1; i < to * sound.sampleRate; i++) { last = keep * (last + s[i]! - s[i - 1]!); sum += last ** 2 }
      }
      return 10 * Math.log10(sum / (to - from) / 2 / sound.sampleRate + 1e-12)
    }
    const at = async (sound: string, away: number) => loud((await render({ floor: 'asphalt', speed: 0, wet: 0 }, { seconds: 16, alone: 'places', more: synth => { synth.surround({ x: 0, z: 0, yaw: 0 }, [{ id: 'o', sound, x: 0, z: -away }]) } })).sound)
    const each = await Promise.all(Object.entries(performers).map(async ([name, { full, far }]) => ({ name, near: await at(name, full), out: await at(name, far * .97) })))
    const { sound } = await render({ floor: 'asphalt', speed: 0, wet: 0 }, { seconds: 5, alone: false, more: (synth, now) => {
      synth.ambience(now < 2 ? { rain: 1 } : undefined)
      synth.surround({ x: 0, z: 0, yaw: 0 }, now < 2 ? [{ id: 'o', sound: 'cascade', x: 0, z: -5 }] : [])
    } })
    return {
      each, trail: loud((await render({ floor: 'trail', speed: 5, wet: 0 }, { seconds: 3 })).sound),
      awake: loud(sound, 1, 2), dozing: loud(sound, 2.1, 2.3), asleep: loud(sound, 4, 5),
    }
  }, 0)
  for (const { name, near, out } of heard.each) {
    // The ride is always what is heard best.
    expect(near, name).toBeLessThan(heard.trail + 1)
    expect(near, name).toBeGreaterThan(-82)
    expect(out, name).toBeLessThan(near - 9)
  }
  expect(heard.dozing).toBeLessThan(heard.awake)
  expect(heard.dozing).toBeGreaterThan(heard.awake - 9)
  expect(heard.asleep).toBeLessThan(heard.awake - 40)
})

test('la música acompaña bajo el rodado, crece al pedalear y calla junto al carrusel', async ({ page }) => {
  const heard = await measure(page, async ({ lab }) => {
    const { render } = await import(/* @vite-ignore */ lab) as Lab
    // The ear hardly notices what is below 500 Hz.
    const loud = (sound: AudioBuffer, from: number) => {
      const s = sound.getChannelData(0), keep = Math.exp(-2 * Math.PI * 500 / sound.sampleRate), start = Math.round(from * sound.sampleRate)
      let last = 0, sum = 0
      for (let i = start + 1; i < s.length; i++) { last = keep * (last + s[i]! - s[i - 1]!); sum += last ** 2 }
      return 10 * Math.log10(sum / (s.length - start) + 1e-12)
    }
    // The first song begins some seconds after the game does.
    const play = async (speed: number, hour: number, rain = 0, beside = false) => loud((await render({ floor: 'trail', speed, wet: 0 }, { seconds: 14, fps: 20, alone: 'music', more: (synth, now) => {
      synth.ambience({ rain })
      synth.surround({ x: 0, z: 0, yaw: 0 }, beside && now > 6 ? [{ id: 'o', sound: 'carousel', x: 0, z: -3 }] : [])
      synth.score({ hour, night: 0, rain, speed, orders: 9, party: 900 })
    } })).sound, 9)
    const [morning, noon, dusk, night, wet, still, carousel, trail] = await Promise.all([play(8, 8), play(8, 13), play(8, 18), play(8, 23), play(8, 13, 1), play(0, 8), play(8, 8, 0, true), render({ floor: 'trail', speed: 5, wet: 0 }, { seconds: 3 }).then(({ sound }) => loud(sound, 0))])
    return { songs: { morning, noon, dusk, night, wet }, still, carousel, trail }
  }, 0)
  for (const [name, level] of Object.entries(heard.songs)) {
    expect(level, name).toBeLessThan(heard.trail + 1)
    expect(level, name).toBeGreaterThan(heard.trail - 16)
  }
  expect(heard.still).toBeLessThan(heard.songs.morning - 2)
  expect(heard.still).toBeGreaterThan(-75)
  expect(heard.carousel).toBeLessThan(heard.songs.morning - 25)
})

test('los volúmenes del menú se manejan con teclado, se recuerdan y Silenciar no los cambia', async ({ page }) => {
  await page.goto('/')
  await page.waitForSelector('canvas[data-pose]')
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('app-rider-volumen') ?? 'null') as unknown)
  await page.keyboard.press('Escape')
  const effects = page.getByRole('slider', { name: 'Bicicleta y efectos' }), ambience = page.getByRole('slider', { name: 'Ambiente' }), music = page.getByRole('slider', { name: 'Música' })
  await expect(effects).toHaveValue('70')
  await expect(ambience).toHaveValue('70')
  await effects.focus()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(effects).toHaveValue('60')
  // Down goes on to the next one, without touching any of them.
  await page.keyboard.press('ArrowDown')
  await expect(ambience).toBeFocused()
  await page.keyboard.press('End')
  await expect(ambience).toHaveValue('100')
  await page.keyboard.press('ArrowDown')
  await expect(music).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(music).toHaveValue('65')
  expect(await stored()).toEqual({ effects: .6, ambience: 1, music: .65 })
  await page.getByRole('button', { name: 'Silenciar' }).click()
  await expect(page.getByRole('button', { name: 'Activar sonido' })).toBeVisible()
  await expect(effects).toHaveValue('60')
  await page.reload()
  await page.waitForSelector('canvas[data-pose]')
  await page.keyboard.press('Escape')
  await expect(effects).toHaveValue('60')
  await expect(ambience).toHaveValue('100')
  // A damaged record does not stop the game.
  await page.evaluate(() => { localStorage.setItem('app-rider-volumen', '{"effects":"mucho') })
  await page.reload()
  await page.waitForSelector('canvas[data-pose]')
  await page.keyboard.press('Escape')
  await expect(effects).toHaveValue('70')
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
