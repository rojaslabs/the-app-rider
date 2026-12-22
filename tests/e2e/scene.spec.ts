import { test, expect } from '@playwright/test'

test('desplaza el cubo con ambos teclados', async ({ page }) => {
  await page.goto('/')
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-x', '0')
  await page.keyboard.down('ArrowRight')
  await expect.poll(async () => Number(await canvas.getAttribute('data-x'))).toBeGreaterThan(0)
  await page.keyboard.up('ArrowRight')
  await page.keyboard.down('w')
  await expect.poll(async () => Number(await canvas.getAttribute('data-z'))).toBeLessThan(0)
  await page.keyboard.up('w')
})
