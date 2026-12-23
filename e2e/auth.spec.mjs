import { test, expect } from '@playwright/test'
import assert from 'node:assert/strict'

test('Inscription simulée, visibilité et réinitialisation', async ({
  page: p,
  baseURL: root,
}) => {
  await p.route('**/api/**', (r) =>
    r.request().method() === 'GET' ? r.continue() : r.abort(),
  )
  await p.goto(root)
  await p.click('.account [data-text=signup]')
  const pw = p.locator('[name=password]'),
    rules = p.locator('#password-rules')
  const eye = p.locator('[aria-controls=auth-password]')
  const second = p.locator('[aria-controls=auth-confirm]')
  const confirm = p.locator('#auth-confirm')
  const type = (el) => el.getAttribute('type')
  assert.equal(await p.locator('.eye:visible').count(), 2)
  await pw.fill('Test-Exemple1')
  await confirm.fill('Test-Exemple1')
  const showLabel = await eye.getAttribute('aria-label')
  await eye.click()
  assert.equal(await type(pw), 'text')
  assert.equal(await type(confirm), 'password')
  assert.notEqual(await eye.getAttribute('aria-label'), showLabel)
  await second.press('Enter')
  assert.equal(await type(confirm), 'text')
  await eye.click()
  assert.equal(await type(pw), 'password')
  assert.equal(await type(confirm), 'text')
  assert.equal(await pw.inputValue(), 'Test-Exemple1')
  await p.click('#dismiss')
  await p.click('.account [data-text=signup]')
  assert.equal(await type(confirm), 'password')
  assert.equal(await confirm.inputValue(), '')
  await second.click()
  await p.click('#login')
  assert.equal(await type(confirm), 'password')
  assert.equal(await p.locator('.eye:visible').count(), 1)
  await eye.click()
  await p.click('#signup')
  assert.equal(await type(pw), 'password')
  const check = async (value, expected) => {
    await pw.fill(value)
    assert.equal(
      await rules
        .locator('li')
        .evaluateAll((rows) =>
          rows.map((r) => (r.dataset.met === 'true' ? 1 : 0)).join(''),
        ),
      expected,
    )
    assert.equal(
      await pw.evaluate((el) => el.validity.valid),
      expected === '111',
    )
  }
  await check('Abcdefghij!', '011')
  await check('abcdefghijk!', '101')
  await check('Abcdefghijk ', '110')
  await check('Abcdefghijk1', '110')
  await check('Ébcdefghijk!', '111')
  await check('Abcdefghijk€', '111')
  await check('Abcdefghijk1', '110')
  assert(
    await p.locator('#auth').evaluate((el) => el.scrollWidth <= el.clientWidth),
  )

  await p.fill('[name=first]', 'Test')
  await p.fill('[name=email]', 'example@example.com')
  await pw.fill('Abcdefghijk!')
  await p.fill('[name=confirm]', 'Abcdefghijk!')
  await p.route(root + 'api/signup', (route) =>
    route.fulfill({ status: 200, json: {} }),
  )
  await p.click('#auth [type=submit]')
  await p.waitForSelector('#auth .notice')
  const text = await p.innerText('#auth .notice')
  assert(text.includes('24') && /pourriels|spam|no deseado/.test(text))
  assert(!(await rules.isVisible()))

  await p.click('#signup')
  await p.click('#login')
  assert(!(await rules.isVisible()))
  await pw.fill('existing')
  assert(await pw.evaluate((el) => el.validity.valid))
  await p.click('#forgot')
  assert(!(await rules.isVisible()))
  await p.goto('about:blank')
  await p.goto(root + '#reset=1.example-token')
  await rules.waitFor()
  assert.equal(await p.locator('.eye:visible').count(), 2)
  await eye.click()
  assert.equal(await type(pw), 'text')
  await check('Abcdefghij!', '011')
  await check('Abcdefghijk!', '111')
})
