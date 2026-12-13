import { test as base, expect } from '@playwright/test'
export { expect }
export const test = base.extend({
  errors: [
    async ({ page }, use) => {
      const errors = []
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text().slice(0, 600))
      })
      page.on('pageerror', (e) => errors.push(String(e)))
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
      })
      await use(errors)
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})
export const btn = (p, name) => p.getByRole('button', { name, exact: true })
export const link = (p, name) => p.getByRole('link', { name, exact: true })
export async function light(page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem('3dstudio:v1'))
      localStorage.setItem(
        '3dstudio:v1',
        JSON.stringify({
          settings: { motion: false, quality: 'low', density: 0.65, shadow: 0, filter: 1 },
        }),
      )
  })
}
export async function opened(page) {
  await expect(btn(page, '觀賞')).toBeVisible()
  await expect(page.locator('canvas.surface')).toBeVisible()
}
export async function layout(page) {
  await expect
    .poll(() =>
      page.evaluate(
        () => Math.max(document.body.scrollWidth, document.documentElement.scrollWidth) - innerWidth,
      ),
    )
    .toBe(0)
}
