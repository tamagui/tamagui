import { expect, test } from '@playwright/test'
import { setupPage } from './test-utils'

test.use({ viewport: { width: 390, height: 844 } })

test.beforeEach(async ({ page }) => {
  await setupPage(page, { name: 'SheetReopenDragCase', type: 'useCase' })
})

test('a sheet that remounts its children can be dragged every time it opens', async ({
  page,
}) => {
  const handle = page.getByTestId('reopen-drag-handle')
  const state = page.getByTestId('reopen-drag-open')

  for (let i = 0; i < 2; i++) {
    await page.getByTestId('reopen-drag-trigger').click()
    await expect(state).toHaveText('open')
    await page.waitForTimeout(1000)

    const box = (await handle.boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    for (let step = 1; step <= 15; step++) {
      await page.mouse.move(x, y + step * 20)
      await page.waitForTimeout(16)
    }
    await page.mouse.up()

    await expect(state).toHaveText('closed')
    // the children unmount once the close animation completes
    await expect(handle).toHaveCount(0)
  }
})
