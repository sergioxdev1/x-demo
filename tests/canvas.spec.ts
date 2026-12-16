import { expect, test } from '@playwright/test'
test('desktop and mobile visuals, drag, resize and runtime errors', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1536, height: 960 })
  await page.goto('/')
  await expect(page.locator('.save-state')).toHaveText('Guardado local')
  await page.screenshot({ path: testInfo.outputPath('desktop.png') })
  await page.getByRole('button', { name: 'Insertar', exact: true }).click()
  await page.locator('.ribbon').getByRole('button', { name: 'Rectángulo', exact: true }).click()
  const object = page.locator('.canvas .selected')
  const box = (await object.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 35, box.y + box.height / 2 + 20, { steps: 5 })
  await page.mouse.up()
  expect(Number(await page.getByLabel('Posición X', { exact: true }).inputValue())).toBeGreaterThan(
    120,
  )
  const handle = (await page.locator('.resize-handle').boundingBox())!
  await page.mouse.move(handle.x + 4, handle.y + 4)
  await page.mouse.down()
  await page.mouse.move(handle.x + 34, handle.y + 24, { steps: 5 })
  await page.mouse.up()
  expect(Number(await page.getByLabel('Ancho del elemento').inputValue())).toBeGreaterThan(280)
  await page.getByRole('button', { name: 'Inicio', exact: true }).click()
  for (let i = 0; i < 3; i++) await page.getByLabel('Deshacer', { exact: true }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByLabel('Cerrar panel de formato').click()
  await page.getByRole('button', { name: 'Inicio', exact: true }).click()
  await page.screenshot({ path: testInfo.outputPath('mobile.png') })
  await expect(page.locator('.mobile-save')).toBeVisible()
  expect(errors).toEqual([])
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true })
  expect(pdf.toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(3)
})
test('failed writes are visible and retry preserves unsaved data', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.save-state')).toHaveText('Guardado local')
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put
    Object.assign(window, {
      restorePut: () => {
        IDBObjectStore.prototype.put = original
      },
    })
    IDBObjectStore.prototype.put = function () {
      throw new DOMException('Simulated quota error', 'QuotaExceededError')
    }
  })
  await page.getByLabel('Nombre de presentación').fill('Recuperada después del error')
  await expect(page.getByRole('alert')).toContainText('No se pudo guardar')
  await page.evaluate(() => (window as unknown as { restorePut(): void }).restorePut())
  await page.getByRole('button', { name: 'Reintentar guardado', exact: true }).click()
  await expect(page.locator('.save-state')).toHaveText('Guardado local')
  await page.reload()
  await expect(page.getByLabel('Nombre de presentación')).toHaveValue(
    'Recuperada después del error',
  )
})
