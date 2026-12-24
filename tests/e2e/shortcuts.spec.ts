import { expect, test } from '@playwright/test'

test('el portón resiste despacio, se rompe con vuelo y sigue abierto al recargar', async ({ page }, info) => {
  test.setTimeout(150_000)
  await page.addInitScript(text => {
    if (sessionStorage.getItem('ready')) return
    sessionStorage.setItem('ready', '1')
    localStorage.setItem('app-rider', text)
  }, JSON.stringify({ version: 2, state: { pose: { x: 25, z: 17.6, yaw: 0, speed: 0 }, mission: { phase: 'idle' }, completed: [], results: {} } }))
  await page.setViewportSize({ width: 800, height: 480 })
  await page.goto('/')
  await page.waitForSelector('canvas[data-pose]')
  const line = page.locator('.tools [data-shortcut="orchard"]').first()
  const opened = () => page.evaluate(() => (JSON.parse(localStorage.getItem('app-rider-atajos') ?? '{}') as { open?: string[] }).open ?? [])
  await expect(line).toHaveAttribute('visibility', 'hidden')
  // Too close to gather speed: it holds, and says why.
  await page.keyboard.down('w')
  await expect(page.locator('.rope')).toHaveText('Con más vuelo se abre', { timeout: 30_000 })
  await page.keyboard.up('w')
  expect(await opened()).toEqual([])
  // From further back it gives way and says its name.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('app-rider')!) as { state: { pose: { x: number, z: number, yaw: number, speed: number } } }
    save.state.pose = { x: 25, z: 32, yaw: 0, speed: 0 }
    sessionStorage.setItem('next', JSON.stringify(save))
  })
  await page.addInitScript(() => {
    const next = sessionStorage.getItem('next')
    if (next) localStorage.setItem('app-rider', next)
    sessionStorage.removeItem('next')
  })
  await page.reload()
  await page.waitForSelector('canvas[data-pose]')
  await page.keyboard.down('w')
  await expect.poll(opened, { timeout: 60_000 }).toEqual(['orchard'])
  await expect(page.locator('.found')).toContainText('Pasaje del Huerto', { timeout: 30_000 })
  await page.keyboard.up('w')
  await expect(line).toHaveAttribute('visibility', 'visible')
  await page.screenshot({ path: info.outputPath('abierto.png') })
  await page.reload()
  await page.waitForSelector('canvas[data-pose]')
  await expect(line).toHaveAttribute('visibility', 'visible')
  await page.keyboard.press('m')
  await expect(page.locator('.atlas [data-shortcut="orchard"]').first()).toHaveAttribute('visibility', 'visible')
})
