import { expect, test } from '@playwright/test'
import type { Pose } from '../../src/core/contracts'

for (const bike of [true, false]) {
  test(bike ? 'pedalada breve y pedaleo continuo' : 'acelerador progresivo e inercia', async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 800, height: 480 })
    await page.goto('/')
    await page.waitForSelector('canvas[data-pose]')
    const meter = page.locator('.speed')
    const kmh = async () => parseInt((await meter.textContent()) ?? '')
    const pace = () => page.locator('canvas').evaluate((c): number => (JSON.parse(c.dataset.pose!) as Pose).speed)
    await expect(meter).toHaveText('0 km/h')
    if (!bike) {
      await page.keyboard.press('p')
      await page.getByRole('button', { name: 'Moto' }).click()
      await page.getByRole('button', { name: 'Aceptar pedido' }).click()
    } else {
      // A single tap is enough to get rolling.
      await page.keyboard.press('w')
      await expect.poll(pace, { timeout: 15_000 }).toBeGreaterThan(.3)
    }
    await page.keyboard.down('ArrowUp')
    await expect.poll(kmh, { timeout: 15_000 }).toBeGreaterThan(10)
    await page.keyboard.up('ArrowUp')
    // Released, it rolls on and loses speed little by little.
    const released = await pace()
    await expect.poll(pace, { timeout: 15_000 }).toBeLessThan(released)
    expect(await pace()).toBeGreaterThan(0)
    await page.keyboard.down('Space')
    await expect(meter).toHaveText('0 km/h', { timeout: 15_000 })
    await page.keyboard.up('Space')
  })
}
