import { expect, test } from '@playwright/test'

for (const bike of [true, false]) {
  test(bike ? 'pedalada breve y pedaleo continuo' : 'acelerador progresivo e inercia', async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 800, height: 480 })
    await page.goto('/')
    const meter = page.locator('.drive')
    const speed = meter.locator('b')
    await expect(meter).toContainText('Pedalear')
    if (!bike) {
      await page.keyboard.press('p')
      await page.getByRole('button', { name: 'Moto' }).click()
      await page.getByRole('button', { name: 'Aceptar pedido' }).click()
      await expect(meter).toContainText('Acelerar')
    } else {
      await page.keyboard.press('w')
      await expect(meter).toContainText('Inercia', { timeout: 15_000 })
      expect(Number(await speed.textContent())).toBeGreaterThan(0)
    }
    await page.keyboard.down('ArrowUp')
    await expect(meter).toContainText(bike ? 'Pedalada' : 'Acelerando')
    await expect.poll(async () => Number(await speed.textContent()), { timeout: 15_000 }).toBeGreaterThan(10)
    await page.keyboard.up('ArrowUp')
    await expect(meter).toContainText('Inercia', { timeout: 15_000 })
    expect(Number(await speed.textContent())).toBeGreaterThan(0)
    await page.keyboard.down('Space')
    await expect(meter).toContainText('Frenando')
    await expect(speed).toHaveText('0', { timeout: 15_000 })
    await page.keyboard.up('Space')
    await expect(meter).toContainText(bike ? 'Pedalear' : 'Acelerar')
  })
}
