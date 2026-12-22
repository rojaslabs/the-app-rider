import { expect, test } from '@playwright/test'
import type { Pose, SaveV1 } from '../../src/core/contracts'

for (const vehicle of ['bike', 'motorbike'] as const) {
  test(`entrega con ${vehicle} y recarga`, async ({ page }, info) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 800, height: 480 })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    const saved = () => page.evaluate((): SaveV1['state'] => JSON.parse(localStorage.getItem('app-rider')!).state)
    const shot = async (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
    const button = (act: string) => page.locator(`button[data-act="${act}"]`)
    await page.goto('/')
    await page.waitForSelector('canvas[data-pose]')
    if (vehicle === 'bike') await page.keyboard.press('p')
    else await button('phone').click()
    await button(vehicle).click()
    await button('accept').click()
    expect(await saved()).toMatchObject({ vehicle, mission: { phase: 'pickup' } })
    await page.keyboard.press('Space')
    await expect(page.locator('dialog')).not.toBeVisible()
    await shot('salida')

    // Read the actual pose after each animation frame. Only keyboard events drive the game.
    async function drive(axis: 'x' | 'z' | 'yaw', target: number) {
      const pose = await page.evaluate(async ({ axis, target }) => {
        const canvas = document.querySelector('canvas')!
        const read = (): Pose => JSON.parse(canvas.dataset.pose!)
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
        function key(code: string, down: boolean) {
          window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
        }
        const code = axis === 'yaw' ? 'KeyD' : 'KeyW'
        key(code, true)
        for (let i = 0; i < 700; i++) {
          const p = read()
          const distance = axis === 'z' ? p.z - target : target - p[axis]
          if (distance <= (axis === 'yaw' ? .06 : p.speed ** 2 / 32)) break
          await frame()
        }
        key(code, false)
        key('Space', true)
        for (let i = 0; i < 120 && read().speed !== 0; i++) await frame()
        key('Space', false)
        return read()
      }, { axis, target })
      console.log(vehicle, axis, pose)
      expect(Math.abs(pose[axis] - target)).toBeLessThan(axis === 'yaw' ? .09 : 1)
    }

    await drive('z', 6)
    await expect(button('interact')).toBeVisible()
    await page.keyboard.press('e')
    expect((await saved()).mission.phase).toBe('delivery')
    await shot('recogida')
    await drive('z', -24)
    await drive('yaw', Math.PI / 2)
    await drive('x', 24)
    await shot('muelle')
    await button('interact').click()
    await expect(page.getByRole('dialog')).toContainText('Inés')
    await shot('dialogo')
    await button(vehicle === 'bike' ? '0' : '1').click()
    await page.reload()
    await expect(page.getByRole('dialog')).toContainText(vehicle === 'bike' ? 'Jacinto' : 'Redonditos')
    await button('0').click()
    await page.reload()
    await expect(page.getByRole('status')).toContainText('Entrega completada')
    expect(await saved()).toMatchObject({
      vehicle, completed: ['rolls'], affinity: { ines: vehicle === 'bike' ? 2 : 1 },
    })
    await shot('fin')
    await button('phone').click()
    await button('replay').click()
    await expect(page.getByRole('status')).toContainText('Un pedido nuevo')
    expect(errors).toEqual([])
  })
}
