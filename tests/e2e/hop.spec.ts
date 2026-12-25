import { expect, test } from '@playwright/test'

test('mantener y soltar Espacio hace saltar la bici, también con el botón táctil', async ({ browser }) => {
  test.setTimeout(120_000)
  const page = await browser.newPage({ viewport: { width: 360, height: 720 }, hasTouch: true })
  await page.goto('/')
  await page.waitForSelector('canvas[data-pose]')
  const air = () => page.evaluate(() => Number(document.querySelector('canvas')!.dataset.air ?? 0))
  // Highest point within a few seconds after letting go.
  const highest = async () => {
    let high = 0
    for (let i = 0; i < 60; i++) {
      const now = await air()
      if (high > .05 && now < high * .5) break
      high = Math.max(high, now)
      await page.waitForTimeout(50)
    }
    return high
  }
  await page.keyboard.down('w')
  await page.waitForFunction(() => (JSON.parse(document.querySelector('canvas')!.dataset.pose!) as { speed: number }).speed > 2)
  await page.keyboard.down('Space')
  await page.waitForTimeout(700)
  expect(await air()).toBe(0)
  await page.keyboard.up('Space')
  expect(await highest()).toBeGreaterThan(.1)
  await page.waitForFunction(() => !document.querySelector('canvas')!.dataset.air)
  const pad = page.getByRole('button', { name: 'Mantén y suelta para saltar' }), box = (await pad.boundingBox())!
  // It does not cover any other pad.
  for (const name of ['Tocar el timbre', 'Avanzar', 'Frenar']) {
    const other = (await page.getByRole('button', { name }).boundingBox())!
    expect(box.x + box.width <= other.x || other.x + other.width <= box.x || box.y + box.height <= other.y || other.y + other.height <= box.y).toBe(true)
  }
  const touch = await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + 20, y: box.y + 20 }] })
  await page.waitForTimeout(600)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  expect(await highest()).toBeGreaterThan(.1)
  await page.close()
})
