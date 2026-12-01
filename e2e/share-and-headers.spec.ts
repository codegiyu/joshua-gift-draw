import { expect, test } from '@playwright/test'

test('the shared link has a title, description and a 1200×630 picture', async ({
  page,
  request,
}) => {
  await page.goto('/')
  await expect(page).toHaveTitle('The Joshua Family Gift Draw')
  const meta = (selector: string) =>
    page.locator(`meta[${selector}]`).getAttribute('content')

  expect(await meta('property="og:title"')).toBe('The Joshua Family Gift Draw')
  expect(await meta('name="description"')).toContain('count down to gift day')
  expect(await meta('name="twitter:card"')).toBe('summary_large_image')
  expect(await meta('name="robots"')).toBe('noindex, nofollow')

  const imageUrl = (await meta('property="og:image"')) ?? ''
  expect(imageUrl).toMatch(/^http:\/\/localhost:\d+\/og\.png\?v=\d+$/)

  const image = await request.get(imageUrl)
  expect(image.status()).toBe(200)
  expect(image.headers()['content-type']).toBe('image/png')
  const png = await image.body()
  // PNG stores width and height at bytes 16–23.
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
})

test('icons, manifest and robots.txt are served', async ({ request }) => {
  for (const path of [
    '/favicon.ico',
    '/icon.svg',
    '/apple-touch-icon.png',
    '/icon-192.png',
    '/icon-maskable-512.png',
    '/manifest.webmanifest',
    '/robots.txt',
    '/avatars/female.svg',
    '/avatars/male.svg',
  ]) {
    expect((await request.get(path)).status(), path).toBe(200)
  }
})

test('pages send security headers, and private pages are never cached', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('gd_rules_seen', '1'))
  const home = await page.goto('/')
  expect(home?.headers()).toMatchObject({
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'x-robots-tag': 'noindex, nofollow',
    'referrer-policy': 'same-origin',
  })

  // Sign in as someone who has already drawn (earlier spec), then reload /me.
  await page.getByRole('button', { name: 'Nawe', exact: true }).click()
  await page.getByLabel('PIN').fill('1234')
  await page.getByRole('button', { name: 'Let me in' }).click()
  await expect(page).toHaveURL(/\/me$/)
  const mine = await page.reload()
  expect(mine?.status()).toBe(200)
  expect(mine?.headers()['cache-control']).toBe('private, no-store')
  await expect(page).toHaveTitle('Your giftee · Joshua Gift Draw')

  const admin = await page.goto('/admin')
  expect(admin?.headers()['cache-control']).toBe('private, no-store')
})

test('an unknown address shows the themed not-found page', async ({ page }) => {
  const response = await page.goto('/nope')
  expect(response?.status()).toBe(404)
  await expect(
    page.getByRole('heading', { name: 'Nothing in this box' }),
  ).toBeVisible()
})
