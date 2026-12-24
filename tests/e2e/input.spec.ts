import { expect, test } from '@playwright/test'
import type { Pose } from '../../src/core/contracts'

test('control táctil en pantalla estrecha', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 720 }, hasTouch: true })
  await page.goto('/')
  await page.getByRole('button', { name: /Teléfono/ }).tap()
  await page.getByRole('button', { name: 'Aceptar pedido' }).tap()
  const pad = await page.getByRole('button', { name: 'Avanzar' }).boundingBox()
  const touch = await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: pad!.x + 20, y: pad!.y + 20 }],
  })
  await page.waitForFunction(() => {
    const p: Pose = JSON.parse(document.querySelector('canvas')!.dataset.pose!)
    return p.z < 23
  })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.close()
})

test('mando simulado abre el teléfono y permite conducir', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 480 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'getGamepads', { value: () => [{
      connected: true,
      axes: [0, document.body?.dataset.gas ? -1 : 0],
      buttons: Array.from({ length: 16 }, (_, i) => ({
        pressed: String(i) === document.body?.dataset.button, value: 0,
      })),
    }] })
  })
  await page.goto('/')
  await page.waitForSelector('canvas[data-pose]')
  await page.evaluate(() => { document.body.dataset.button = '3' })
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.evaluate(() => { document.body.dataset.button = '1' })
  await expect(page.getByRole('dialog')).not.toBeVisible()
  // The big map opens and closes with M, or with the button on the left of the pad.
  await page.keyboard.press('m')
  await expect(page.locator('.atlas svg')).toBeVisible()
  await page.keyboard.press('m')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await page.evaluate(() => { document.body.dataset.button = '8' })
  await expect(page.locator('.atlas svg')).toBeVisible()
  await page.evaluate(() => { document.body.dataset.button = '1' })
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await page.evaluate(() => { document.body.dataset.gas = '1' })
  await page.waitForFunction(() => {
    const p: Pose = JSON.parse(document.querySelector('canvas')!.dataset.pose!)
    return p.z < 23
  })
})
