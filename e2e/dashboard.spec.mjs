import { test, expect } from '@playwright/test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
test('Parcours membre avec stockage simulé', async ({
  page: p,
  baseURL: url,
}) => {
  const width = p.viewportSize().width
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })

  let lists = Array.from({ length: 15 }, () => []),
    revision = 0
  await p.route(url + 'dashboard.html*', (r) =>
    r.fulfill({
      path: fileURLToPath(new URL('../dashboard.html', import.meta.url)),
    }),
  )

  await p.route(url + 'api/**', async (r) => {
    const path = new URL(r.request().url()).pathname
    if (path === '/api/save') {
      const data = r.request().postDataJSON()
      assert.equal(data.revision, revision)
      assert.equal(data.lists.length, 15)
      lists = data.lists
      return r.fulfill({ json: { revision: ++revision } })
    }
    return r.fulfill({
      json: { first: 'Test', lists, revision, csrf: 'example' },
    })
  })
  await p.goto(url + 'dashboard.html')
  await p.waitForSelector('#mytasks')

  const fit = async () =>
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'overflow ' + width + ' ' + p.url(),
    )
  await fit()
  const click = (sel) => p.locator(sel).first().click()
  const action = (a) => click('[data-do="' + a + '"]')
  const fill = (n, v) => p.fill('#editor [name=f' + n + ']', v)
  const submit = async () => {
    await click('#editor .primary')
    await p.waitForSelector('dialog', { state: 'hidden' })
  }
  await p.fill('#quick input', 'Test <img>')
  await click('#quick button')
  await p.waitForSelector('.task')
  await action('check-0')
  await p.waitForSelector('.done')
  await action('new-calendar')
  await fill(1, 'Webinaire')
  await submit()
  await p.waitForSelector('.event')
  await action('new-ads')
  await fill(0, 'Webinaire')
  await fill(2, '100')
  await submit()
  await click('#search')
  await p.click('.results a[href="#links"]')
  await action('new-links')
  for (const [i, x] of [
    'Test',
    'https://example.org/?a=1#demo',
    'Facebook',
    'social',
  ].entries())
    await fill(i, x)
  await submit()
  await action('qr-links-0')
  await p.waitForSelector('.qr img')
  await action('close')
  for (const k of [
    'plans',
    'products',
    'groups',
    'posts',
    'messages',
    'tags',
    'help',
    'comments',
    'invites',
    'calendar',
    'ads',
    'network',
    'sales',
    'tasks',
  ]) {
    if (width < 1001) await click('#menu')
    await click('nav a[href="#' + k + '"]')
    await p.waitForSelector('nav a[aria-current][href="#' + k + '"]', {
      state: 'attached',
    })
    await fit()
    if (['tasks', 'calendar', 'ads'].includes(k)) continue
    await action('new-' + k)
    await fit()
    await fill(0, 'Test')
    if (k === 'network') await fill(1, 'AFF1')
    if (k === 'sales') {
      await fill(1, '110')
      await fill(3, 'CMD-1')
      await fill(4, 'AFF1')
    }
    if (k === 'products') await fill(2, '222')
    if (
      ['comments', 'help', 'groups', 'posts', 'invites', 'messages'].includes(k)
    )
      await fill(1, 'Exemple {nom}')
    if (k === 'plans') {
      assert.match(await p.innerText('#preview'), /73/)
      await fill(3, '99')
      assert.match(await p.innerText('[role=alert]'), /100/)
      await fill(3, '20')
    }
    if (k === 'posts') await click('#repeat')
    await submit()
    await p.waitForSelector('.entry')
    if (k === 'posts') assert.equal(await p.locator('.entry').count(), 4)
    await fit()
  }
  await p.reload()
  await p.waitForSelector('.done')
  await action('delete-tasks-0')
  await click('#erase')
  await p.waitForSelector('.task', { state: 'hidden' })
  assert.equal(errors.length, 0)
})
