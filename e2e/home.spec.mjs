import { test, expect } from '@playwright/test'
test('Accueil et langue du navigateur', async ({ page }, info) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute(
    'lang',
    info.project.use.locale.slice(0, 2),
  )
  await expect(page.locator('.account [data-text=signup]')).toBeVisible()
  await expect(page.locator('h1')).toBeVisible()
})
test('Accès anonyme redirigé', async ({ request }) => {
  const res = await request.get('/dashboard.html', { maxRedirects: 0 })
  expect(res.status()).toBe(302)
  expect(res.headers().location).toBe('/')
})
test('Lien UTM et commissions', async ({ page }) => {
  await page.goto('/#campagne')
  await page.fill('[name=page]', 'https://example.org/?id=1#offre')
  for (const name of ['source', 'medium', 'campaign'])
    await page.fill('[name=' + name + ']', name)
  await page.click('#tracking button')
  const link = new URL(await page.inputValue('#link'))
  expect(link.hash).toBe('#offre')
  expect(link.searchParams.get('id')).toBe('1')
  for (const key of ['source', 'medium', 'campaign'])
    expect(link.searchParams.get('utm_' + key)).toBe(key)
  await page.goto('/#affiliation')
  await expect(page.locator('#result div:last-child')).toContainText('73')
  await page.locator('#levels input').first().fill('99')
  await expect(page.locator('#result')).toContainText('100')
})
