import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from './admin-credentials'

// Only the options that matter: a full device preset can't be set per group.
const desktop = {
  viewport: { width: 1366, height: 850 },
  isMobile: false,
  hasTouch: false,
}

async function signIn(page: Page) {
  await page.goto('/admin')
  await page.getByLabel('Email').fill(E2E_ADMIN_EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(E2E_ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
}

test('the password can be shown and hidden without losing focus', async ({
  page,
}) => {
  await page.goto('/admin')
  const password = page.getByLabel('Password', { exact: true })
  await password.fill('something secret')
  await expect(password).toHaveAttribute('type', 'password')

  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await expect(password).toBeFocused()

  await page.getByRole('button', { name: 'Hide password' }).click()
  await expect(password).toHaveAttribute('type', 'password')
})

test('on a phone, navigation lives in a drawer opened from the header', async ({
  page,
}) => {
  await signIn(page)
  const drawer = page.getByRole('dialog', { name: 'Menu' })
  const menuButton = page.getByRole('button', { name: 'Open menu' })
  await expect(drawer).toBeHidden()

  await menuButton.click()
  await expect(drawer).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(menuButton).toBeFocused()

  await menuButton.click()
  await drawer.getByRole('link', { name: 'Members' }).click()
  await expect(drawer).toBeHidden()
  await expect(page).toHaveURL(/\/admin\/members$/)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Members' }),
  ).toBeVisible()
  const sideScroll = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(sideScroll).toBe(0)
})

test.describe('on a desktop', () => {
  test.use(desktop)

  test('a sidebar reaches every section and sign out ends the session', async ({
    page,
  }) => {
    await signIn(page)
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden()
    const nav = page.getByRole('navigation', { name: 'Admin' })

    for (const name of ['Members', 'Matchups', 'Audit log', 'Overview']) {
      await nav.getByRole('link', { name }).click()
      await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
      await expect(nav.getByRole('link', { name })).toHaveAttribute(
        'aria-current',
        'page',
      )
    }

    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page.getByLabel('Email')).toBeVisible()
    await page.goto('/admin/members')
    await expect(page.getByLabel('Email')).toBeVisible()
  })

  test('fairy lights stay inside their strip on wide screens', async ({
    page,
  }) => {
    for (const width of [1474, 2560]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/admin')
      const clipped = await page.evaluate(() => {
        const strip = document
          .querySelector('[data-string-lights]')!
          .getBoundingClientRect()
        return [...document.querySelectorAll('[data-string-lights] ellipse')]
          .map((bulb) => bulb.getBoundingClientRect())
          .filter((r) => r.right > 0 && r.left < window.innerWidth)
          .filter((r) => r.bottom > strip.bottom || r.top < strip.top).length
      })
      expect(clipped, `clipped bulbs at ${width}px`).toBe(0)
    }
  })
})
