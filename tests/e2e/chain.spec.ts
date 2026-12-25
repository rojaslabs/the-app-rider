import { expect, test, type Page } from '@playwright/test'
import type { SaveV2 } from '../../src/core/contracts'

const saved = (page: Page) => page.evaluate((): SaveV2 => JSON.parse(localStorage.getItem('app-rider')!))
async function open(page: Page, save: object) {
  // Only the first time: reloading has to find what the game itself has saved.
  await page.addInitScript(text => {
    if (sessionStorage.getItem('ready')) return
    sessionStorage.setItem('ready', '1')
    localStorage.setItem('app-rider', text)
  }, JSON.stringify(save))
  await page.setViewportSize({ width: 800, height: 480 })
  await page.goto('/')
  await page.waitForSelector('canvas[data-pose]')
}

test('una partida de la versión 1 sigue con el pedido de la harina', async ({ page }) => {
  test.setTimeout(90_000)
  await open(page, { version: 1, state: { day: 1, pose: { x: 0, z: 12, yaw: 0, speed: 0 }, mission: { phase: 'idle' }, completed: ['rolls'] } })
  await expect(page.getByRole('status')).toContainText('Tienes un mensaje nuevo')
  await page.keyboard.press('p')
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.locator('article')).toContainText('Molino de los Girasoles → Panadería Miga')
  await page.getByRole('button', { name: 'Aceptar pedido' }).click()
  await expect(page.getByRole('status')).toContainText('Recoger · Molino de los Girasoles')
  expect(await saved(page)).toMatchObject({ version: 2, state: { pose: { x: 0, z: 12 }, mission: { phase: 'pickup', orderId: 'flour' }, completed: ['rolls'], results: { rolls: 'perfect' } } })
})

test('entrega de la harina con el timbre, escena, recarga y reinicio', async ({ page }, info) => {
  test.setTimeout(180_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await open(page, { version: 2, state: { pose: { x: -1, z: 8, yaw: 0, speed: 0 }, mission: { phase: 'delivery', orderId: 'flour' }, completed: ['rolls'], results: { rolls: 'perfect' } } })
  await expect(page.locator('.load')).toContainText('Pesada')
  await expect(page.locator('button[data-act="interact"]')).toBeVisible()
  await page.screenshot({ path: info.outputPath('antes.png') })
  await page.keyboard.press('q')
  // Tomasa takes the sacks and answers; meanwhile the bicycle waits.
  const bubble = page.locator('.bubble')
  await expect(bubble).toContainText('Tomasa', { timeout: 30_000 })
  await expect(bubble).toContainText('¡Harina recién molida!')
  await page.screenshot({ path: info.outputPath('escena.png') })
  expect((await saved(page)).state).toMatchObject({ mission: { phase: 'idle' }, completed: ['rolls', 'flour'], results: { flour: 'perfect' } })
  // Any control goes back to riding.
  await page.keyboard.press('w')
  await expect(page.locator('.junco')).not.toHaveClass(/watching/)
  await expect(page.getByRole('status')).toContainText('Entrega completada')
  await page.reload()
  await page.waitForSelector('canvas[data-pose]')
  await expect(page.getByRole('status')).toContainText('Tienes un mensaje nuevo')
  await page.screenshot({ path: info.outputPath('despues.png') })
  await page.keyboard.press('p')
  await expect(page.locator('article')).toContainText('Nilo')
  await page.locator('button[data-act="replay"]').click()
  await expect(page.getByRole('status')).toContainText('Un pedido nuevo')
  expect((await saved(page)).state).toMatchObject({ completed: [], results: {}, mission: { phase: 'idle' } })
  expect(errors).toEqual([])
})

test('la torta que se rompió sigue rota al recargar y Nilo la recibe igual', async ({ page }, info) => {
  test.setTimeout(120_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await open(page, { version: 2, state: { pose: { x: 54, z: 335, yaw: -1.57, speed: 0 }, mission: { phase: 'delivery', orderId: 'cake', rough: true }, completed: ['rolls', 'flour'], results: { rolls: 'perfect', flour: 'perfect' } } })
  await expect(page.locator('.load')).toContainText('Delicada')
  await expect(page.locator('.load')).toHaveAttribute('data-mood', 'damaged')
  await page.screenshot({ path: info.outputPath('torta.png') })
  await page.keyboard.press('q')
  const bubble = page.locator('.bubble')
  await expect(bubble).toContainText('Nilo', { timeout: 30_000 })
  await expect(bubble).toContainText('¡Se desarmó!')
  expect((await saved(page)).state).toMatchObject({ mission: { phase: 'idle' }, completed: ['rolls', 'flour', 'cake'], results: { cake: 'rough' } })
  await expect(page.getByRole('status')).toContainText('Entrega completada', { timeout: 30_000 })
  await page.screenshot({ path: info.outputPath('quiosco.png') })
  expect(errors).toEqual([])
})

test('los faroles cierran la cadena y todo sigue ahí al recargar', async ({ page }, info) => {
  test.setTimeout(120_000)
  const errors: string[] = [], completed = ['rolls', 'flour', 'cake']
  page.on('pageerror', error => errors.push(error.message))
  await open(page, { version: 2, state: { pose: { x: 55, z: 335.3, yaw: -1.57, speed: 0 }, mission: { phase: 'delivery', orderId: 'lamps' }, completed, results: { rolls: 'perfect', flour: 'perfect', cake: 'rough' } } })
  await expect(page.locator('.load')).toContainText('Alta')
  await page.screenshot({ path: info.outputPath('faroles.png') })
  await page.keyboard.press('q')
  const bubble = page.locator('.bubble')
  await expect(bubble).toContainText('Elvira', { timeout: 30_000 })
  await expect(bubble).toContainText('¡Qué lindos!')
  expect((await saved(page)).state).toMatchObject({ mission: { phase: 'idle' }, completed: [...completed, 'lamps'], results: { cake: 'rough', lamps: 'perfect' } })
  await page.keyboard.press('w')
  await expect(page.locator('.junco')).not.toHaveClass(/watching/)
  await page.reload()
  await page.waitForSelector('canvas[data-pose]')
  await expect(page.locator('canvas')).toBeVisible()
  await page.screenshot({ path: info.outputPath('camino.png') })
  expect((await saved(page)).state.completed).toEqual([...completed, 'lamps'])
  expect(errors).toEqual([])
})
