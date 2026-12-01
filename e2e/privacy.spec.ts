import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { createToken, verifyToken } from '../src/server/auth/token'
import { E2E_SESSION_SECRET } from './admin-credentials'

// Runs after member-flow, so everyone has drawn. The seed gives each member the
// wishlist "<name> likes surprises", which marks whose match is on the page.
const ME = 'Iya'

async function signIn(page: Page) {
  await page.addInitScript(() => localStorage.setItem('gd_rules_seen', '1'))
  await page.goto('/')
  await page.getByRole('button', { name: ME, exact: true }).click()
  await page.getByLabel('PIN', { exact: true }).fill('1234')
  await page.getByRole('button', { name: 'Let me in' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your slip is folded' }),
  ).toBeVisible()
}

/** Re-signs the session as if the PIN had been typed `secondsAgo`. */
async function agePin(page: Page, secondsAgo: number) {
  const cookie = (await page.context().cookies()).find(
    (c) => c.name === 'gd_member',
  )
  const payload = verifyToken(cookie?.value ?? '', E2E_SESSION_SECRET)
  if (!cookie || !payload) throw new Error('no member session')
  const value = createToken(
    { ...payload, pinAt: Math.floor(Date.now() / 1000) - secondsAgo },
    E2E_SESSION_SECRET,
  )
  await page.context().addCookies([{ ...cookie, value }])
}

/** Other people's wishlists anywhere in the page's HTML or embedded data. */
async function matchesInPage(page: Page): Promise<Array<string>> {
  const html = await page.content()
  return [...html.matchAll(/(\w+) likes surprises/g)]
    .map((m) => m[1])
    .filter((name) => name !== ME)
}

const title = (page: Page) => page.locator('#giftee-title')
const openSlip = (page: Page) =>
  page.getByRole('button', { name: 'Open my slip' })

test('the match is folded away and not in the page until it is opened', async ({
  page,
}) => {
  await signIn(page)
  const served = await page.reload()
  expect(await served?.text()).not.toMatch(
    new RegExp(`(?!${ME})\\b\\w+ likes surprises`),
  )
  await expect(title(page)).toHaveCount(0)
  expect(await matchesInPage(page)).toEqual([])

  // The PIN was typed moments ago, so one tap opens it.
  await openSlip(page).click()
  await expect(title(page)).toBeVisible()
  expect(await matchesInPage(page)).toHaveLength(1)

  await page.getByRole('button', { name: 'Fold it away' }).click()
  await expect(title(page)).toHaveCount(0)
  expect(await matchesInPage(page)).toEqual([])
})

test('switching away from the tab folds it again', async ({ page }) => {
  await signIn(page)
  await openSlip(page).click()
  await expect(title(page)).toBeVisible()
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(title(page)).toHaveCount(0)
  await expect(openSlip(page)).toBeVisible()
})

test('after a few minutes, opening it asks for the PIN again', async ({
  page,
}) => {
  await signIn(page)
  await agePin(page, 10 * 60)
  await page.reload()

  await openSlip(page).click()
  await expect(
    page.getByRole('heading', { name: 'Enter your PIN' }),
  ).toBeVisible()
  expect(await matchesInPage(page)).toEqual([])

  await page.getByLabel('PIN', { exact: true }).fill('0000')
  await page.getByRole('button', { name: 'Open my slip' }).click()
  await expect(page.getByRole('alert')).toContainText("doesn't match")
  await expect(title(page)).toHaveCount(0)

  await page.getByLabel('PIN', { exact: true }).fill('1234')
  await page.getByRole('button', { name: 'Open my slip' }).click()
  await expect(title(page)).toBeVisible()
})

test('an open match folds itself when the PIN window runs out', async ({
  page,
}) => {
  await signIn(page)
  await agePin(page, 5 * 60 - 4) // about four seconds left
  await page.reload()
  await openSlip(page).click()
  await expect(title(page)).toBeVisible()
  await expect(title(page)).toHaveCount(0, { timeout: 10_000 })
})

test('the Home button reaches the homepage without signing out', async ({
  page,
}) => {
  await signIn(page)
  await page.getByRole('link', { name: 'Home' }).click()
  await expect(page).toHaveURL(/\?home=true$/)
  await expect(
    page.getByRole('heading', { name: `You’re in, ${ME}` }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Who are you?' })).toHaveCount(
    0,
  )
  expect(await matchesInPage(page)).toEqual([])

  await page.getByRole('link', { name: 'Go to my page' }).click()
  await expect(page).toHaveURL(/\/me$/)

  // Simply opening the app still goes straight to their own page.
  await page.goto('/')
  await expect(page).toHaveURL(/\/me$/)

  await page.getByRole('link', { name: 'Home' }).click()
  await page.getByRole('button', { name: `Not ${ME}? Sign out` }).click()
  await expect(
    page.getByRole('heading', { name: 'Who are you?' }),
  ).toBeVisible()
})
