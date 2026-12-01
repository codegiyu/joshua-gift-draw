import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

/** Counts every note the page actually starts playing. */
async function countNotes(page: Page) {
  await page.addInitScript(() => {
    const win = window as unknown as { notes: number }
    win.notes = 0
    for (const Source of [OscillatorNode, AudioBufferSourceNode]) {
      // Both kinds take an optional start time; extra buffer arguments aren't used here.
      const original: (when?: number) => void = Source.prototype.start
      Source.prototype.start = function (
        this: AudioScheduledSourceNode,
        when?: number,
      ) {
        win.notes++
        original.call(this, when)
      }
    }
  })
}

const notes = (page: Page) =>
  page.evaluate(() => (window as unknown as { notes: number }).notes)

const gear = (page: Page) =>
  page.getByRole('button', { name: 'Settings', exact: true })
const panel = (page: Page) => page.getByRole('dialog', { name: 'Settings' })
const toggle = (page: Page, name: string) =>
  panel(page).getByRole('switch', { name })

test.beforeEach(async ({ page }) => {
  await countNotes(page)
  await page.addInitScript(() => localStorage.setItem('gd_rules_seen', '1'))
})

test('every public page has the settings menu; the admin does not', async ({
  page,
}) => {
  for (const path of ['/', '/not-a-page']) {
    await page.goto(path)
    await expect(gear(page), path).toBeVisible()
  }
  await page.goto('/admin')
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(gear(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Show password' }).click()
  expect(await notes(page), 'the admin is silent').toBe(0)
})

test('the menu opens from the gear and closes with Escape', async ({
  page,
}) => {
  await page.goto('/')
  await expect(panel(page)).toBeHidden()
  await gear(page).click()
  await expect(panel(page)).toBeVisible()
  await expect(gear(page)).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(panel(page)).toBeHidden()
  await expect(gear(page)).toHaveAttribute('aria-expanded', 'false')

  const sideScroll = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(sideScroll).toBe(0)
})

test('clicks make sound until effects are switched off, and it is remembered', async ({
  page,
}) => {
  await page.goto('/')
  expect(await notes(page), 'silent until touched').toBe(0)
  await gear(page).click()
  await expect.poll(() => notes(page)).toBeGreaterThan(0)

  const effects = toggle(page, 'Sound effects')
  await expect(effects).toBeChecked()
  await effects.click()
  await expect(effects).not.toBeChecked()
  const muted = await notes(page)
  await toggle(page, 'Calmer motion').click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Peace', exact: true }).click()
  expect(await notes(page)).toBe(muted)

  await page.reload()
  await gear(page).click()
  await expect(toggle(page, 'Sound effects')).not.toBeChecked()
  expect(await notes(page)).toBe(0)
})

test('music is off by default, loops when on, and stops when off', async ({
  page,
}) => {
  await page.goto('/')
  await gear(page).click()
  const music = toggle(page, 'Background music')
  await expect(music).not.toBeChecked()
  await toggle(page, 'Sound effects').click() // so only music makes notes

  await music.click()
  const started = await notes(page)
  // Keeps playing with no further taps.
  await expect.poll(() => notes(page)).toBeGreaterThan(started + 6)

  await music.click()
  await expect(music).not.toBeChecked()
  await page.waitForTimeout(400)
  const stopped = await notes(page)
  await page.waitForTimeout(900)
  expect(await notes(page)).toBe(stopped)
})

test('volume zero is silent', async ({ page }) => {
  await page.goto('/')
  await gear(page).click()
  await panel(page).getByRole('slider').fill('0')
  await expect(panel(page).getByText('0%')).toBeVisible()
  const before = await notes(page)
  await toggle(page, 'Calmer motion').click()
  expect(await notes(page)).toBe(before)
})

test('calmer motion applies to the page and survives a reload', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator('[data-calm]')).toHaveCount(0)
  await gear(page).click()
  await toggle(page, 'Calmer motion').click()
  await expect(page.locator('[data-calm]')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('[data-calm]')).toHaveCount(1)
})

test('How it works replays the rules from the menu', async ({ page }) => {
  await page.goto('/')
  await gear(page).click()
  await panel(page).getByRole('button', { name: 'How it works' }).click()
  const rules = page.getByRole('dialog', { name: 'How it works' })
  await expect(rules.getByRole('group', { name: 'Step 1 of 4' })).toBeVisible()
  await expect(panel(page)).toBeHidden()
  await rules.getByRole('button', { name: 'Skip' }).click()
  await expect(rules).toBeHidden()
})
