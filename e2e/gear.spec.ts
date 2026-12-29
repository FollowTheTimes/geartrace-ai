import { test, expect } from '@playwright/test'

test('3D, retrieval, PDF evidence, earlier edition and reset', async ({ page, baseURL }) => {
  const remote: string[] = []
  page.on('request', (r) => {
    if (
      r.url().startsWith('http') &&
      (new URL(r.url()).origin !== new URL(baseURL!).origin ||
        new URL(r.url()).pathname.includes('/api/'))
    )
      remote.push(r.url())
  })
  await page.goto('./')
  await expect(page.locator('.model canvas, .model .schematic')).toHaveCount(1, { timeout: 18000 })
  await page.getByText('爆炸拆解').click()
  await expect(page.getByText('爆炸拆解')).toHaveClass(/active/)
  await page.locator('.sourcestack button').first().click()
  await expect(page.locator('.highlight')).toBeVisible({ timeout: 15000 })
  expect(
    await page.locator('.paper canvas').evaluate((el: HTMLCanvasElement) => el.width),
  ).toBeGreaterThan(500)
  await page.locator('.comparebox').click()
  await expect(page.locator('.proofside')).toContainText('±2.0')
  await expect(page.locator('.highlight')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByText('旧版阈值是多少？', { exact: true }).click()
  await expect(page.locator('.answer')).toContainText('±2.0')
  await page.getByLabel('诊断问题').fill('A071 为什么会右偏')
  await page.getByLabel('发送问题').click()
  await expect(page.locator('.answer')).toContainText('18 ms')
  await page.getByLabel('诊断问题').fill('未知故障 E999')
  await page.getByLabel('发送问题').click()
  await expect(page.locator('.answer')).toContainText('没有足够依据')
  await page.getByRole('button', { name: '诊断记录' }).click()
  await expect(page.locator('.record')).toHaveCount(3)
  await page.keyboard.press('Escape')
  await page.getByLabel('重置演示').click()
  await page.getByText('确认重置').click()
  await expect(page.locator('.answer')).toContainText('1.5')
  expect(remote).toEqual([])
})
test('2D fallback, file import and mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./?view=2d')
  await page.locator('svg.schematic [aria-label="控制单元"]').press('Enter')
  await expect(page.locator('.answer')).toContainText('配方')
  await page.getByText('知识库', { exact: true }).click()
  await page.locator('input[type=file]').setInputFiles({
    name: '工艺.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('蒸汽管线记录为石榴紫色。'),
  })
  await expect(page.getByText('工艺.txt', { exact: false })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByLabel('诊断问题').fill('蒸汽管线')
  await page.getByLabel('发送问题').click()
  await expect(page.locator('.answer')).toContainText('石榴紫')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})
