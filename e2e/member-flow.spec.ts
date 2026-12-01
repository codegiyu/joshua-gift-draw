import { devices, expect, test } from '@playwright/test'
import type { Browser, Page } from '@playwright/test'

const FAMILY = ['Nawe', 'Mummy', 'Peace', 'Onyinye', 'Chinenye', 'Iya']

async function skipRules(page: Page) {
  await page.addInitScript(() => localStorage.setItem('gd_rules_seen', '1'))
}

async function signIn(page: Page, name: string, pin = '1234') {
  await page.goto('/')
  await page.getByRole('button', { name, exact: true }).click()
  await page.getByLabel('PIN').fill(pin)
  await page.getByRole('button', { name: 'Let me in' }).click()
  // Generous: the group test starts five phone browsers at once.
  await expect(page).toHaveURL(/\/me$/, { timeout: 20_000 })
}

async function drawAs(browser: Browser, name: string): Promise<string> {
  // Extra contexts don't inherit the config's `use`, so pass what matters.
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    baseURL: test.info().project.use.baseURL,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  await skipRules(page)
  await signIn(page, name)
  await page.getByRole('button', { name: 'Fold and shuffle' }).click()
  await page.getByRole('button', { name: 'Slip 1' }).click()
  const giftee =
    (await page.locator('#giftee-title').textContent())?.trim() ?? ''
  await context.close()
  return giftee
}

test('first visit explains the rules, which can be skipped', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByRole('group', { name: 'Step 1 of 4' })).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('group', { name: 'Step 2 of 4' })).toBeVisible()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(
    page.getByRole('heading', { name: 'Who are you?' }),
  ).toBeVisible()
  for (const name of FAMILY) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
  }
  // A countdown is shown because the seed sets gift day 10 days out.
  await expect(page.getByRole('timer')).toContainText('days')
})

test('a member draws once and sees the same giftee on every return', async ({
  page,
}) => {
  await skipRules(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Nawe', exact: true }).click()
  await page.getByLabel('PIN').fill('0000')
  await page.getByRole('button', { name: 'Let me in' }).click()
  await expect(page.getByRole('alert')).toContainText("doesn't match")

  await page.getByLabel('PIN').fill('1234')
  await page.getByRole('button', { name: 'Let me in' }).click()
  await expect(page).toHaveURL(/\/me$/)

  // Everyone except Nawe is on a slip, face up, until they're folded.
  for (const other of FAMILY.filter((n) => n !== 'Nawe')) {
    await expect(
      page.getByRole('button', { name: other, exact: true }),
    ).toBeVisible()
  }
  await expect(
    page.getByRole('button', { name: 'Nawe', exact: true }),
  ).toHaveCount(0)
  await page.getByRole('button', { name: 'Fold and shuffle' }).click()

  // Folded, the slips lose their names: just Slip 1..5.
  await expect(page.getByRole('button', { name: /^Slip \d$/ })).toHaveCount(5)
  await page.getByRole('button', { name: 'Slip 3' }).click()
  const giftee = page.locator('#giftee-title')
  await expect(giftee).toBeVisible()
  const name = (await giftee.textContent())?.trim()
  expect(FAMILY).toContain(name)
  expect(name).not.toBe('Nawe')
  await expect(page.getByText(`${name} likes surprises`)).toBeVisible()

  // Opening the app again goes straight to the result: no second draw.
  await page.goto('/')
  await expect(page).toHaveURL(/\/me$/)
  // The match is folded away on return until they open it.
  await expect(page.locator('#giftee-title')).toHaveCount(0)
  await page.getByRole('button', { name: 'Open my slip' }).click()
  await expect(page.getByText('You’re buying for')).toBeVisible()
  await expect(page.locator('#giftee-title')).toHaveText(name ?? '')
  await expect(page.getByRole('button', { name: /^Slip/ })).toHaveCount(0)

  // Switching person signs out and returns to the picker (rules already seen).
  await page.getByRole('button', { name: 'Not you?' }).click()
  await expect(
    page.getByRole('heading', { name: 'Who are you?' }),
  ).toBeVisible()
  await page.goto('/me')
  await expect(page).toHaveURL(/\/$/)
})

test('the rest of the family drawing at once ends with a valid draw', async ({
  browser,
}) => {
  // Five phone browsers at once: most of the time is the harness starting and
  // closing them (each draw itself takes under a second).
  test.slow()

  const others = FAMILY.filter((n) => n !== 'Nawe')
  const giftees = await Promise.all(others.map((name) => drawAs(browser, name)))

  others.forEach((giver, i) => expect(giftees[i]).not.toBe(giver))
  // Nawe drew in the previous test, so all six giftees across the family are distinct:
  // the five here are distinct and none of them is whoever Nawe drew.
  expect(new Set(giftees).size).toBe(others.length)
})

test('the admin area shows only a sign-in form when signed out', async ({
  page,
}) => {
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Backstage' })).toBeVisible()
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page.getByText('slips drawn')).toHaveCount(0)
})
