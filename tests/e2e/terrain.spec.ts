import { expect, test } from '@playwright/test'
import type { Pose, SaveV1 } from '../../src/core/contracts'

// Start at the gap opposite the bakery. Movement after loading uses the game controls.
test('cruza la pradera, regresa a la calle y aprovecha la bajada', async ({ page }, info) => {
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 800, height: 500 })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', event => { if (event.type() === 'error') errors.push(event.text()) })
  await page.addInitScript(() => {
    const snapshot: SaveV1 = {
      version: 1, state: {
        day: 1, vehicle: 'bike', completed: [],
        mission: { phase: 'idle' }, pose: { x: 0, z: 8, yaw: Math.PI / 2, speed: 0 },
      },
    }
    localStorage.setItem('app-rider', JSON.stringify(snapshot))
  })
  await page.goto('/')
  await page.waitForSelector('canvas[data-pose]')
  const surface = page.locator('.ground')
  const read = async () => page.locator('canvas').evaluate((c): Pose => JSON.parse(c.dataset.pose!))
  function waitFor(axis: keyof Pose, value: number, less = false) {
    return page.waitForFunction(({ axis, value, less }) => {
      const p: Pose = JSON.parse(document.querySelector('canvas')!.dataset.pose!)
      return less ? p[axis] <= value : p[axis] >= value
    }, { axis, value, less }, { timeout: 90_000 })
  }
  const park = async () => {
    await page.keyboard.down('Space')
    await page.waitForFunction(() => JSON.parse(document.querySelector('canvas')!.dataset.pose!).speed === 0)
    await page.keyboard.up('Space')
  }
  await expect(surface).toContainText('Calle')
  await page.keyboard.down('w')
  await waitFor('x', 9)
  await page.keyboard.up('w')
  await park()
  await expect(surface).toContainText('Pradera')
  await page.screenshot({ path: info.outputPath('pradera.png') })
  await page.keyboard.down('s')
  await waitFor('x', 2, true)
  await page.keyboard.up('s')
  await park()
  await expect(surface).toContainText('Calle')
  await page.keyboard.down('a')
  await waitFor('yaw', .08, true)
  await page.keyboard.up('a')
  await expect(surface).toContainText('↘')
  const top = await read()
  await page.keyboard.press('w')
  // One short stroke is over after the first metre: from here on only the hill pulls.
  await waitFor('z', top.z - 1, true)
  const start = await read()
  await waitFor('z', start.z - 3, true)
  const end = await read()
  expect(end.speed).toBeGreaterThan(start.speed)
  await park()
  expect((await read()).speed).toBe(0)
  expect(errors).toEqual([])
})
