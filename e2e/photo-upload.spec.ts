import { Resvg } from '@resvg/resvg-js'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from './admin-credentials'

/** 900×600 in three vertical bands: red, green, blue. */
const bandedPhoto = () =>
  new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600">
      <rect width="300" height="600" fill="#ff0000"/>
      <rect x="300" width="300" height="600" fill="#00ff00"/>
      <rect x="600" width="300" height="600" fill="#0000ff"/>
    </svg>`,
  )
    .render()
    .asPng()

const photoFile = () => ({
  name: 'family.png',
  mimeType: 'image/png',
  buffer: bandedPhoto(),
})

async function editFirstMember(page: Page) {
  await page.goto('/admin')
  await page.getByLabel('Email').fill(E2E_ADMIN_EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(E2E_ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
  await page.goto('/admin/members')
  await page.getByRole('button', { name: 'Edit' }).first().click()
}

/** Saves, then waits for the form to close: its preview is a picture too. */
async function save(page: Page) {
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.locator('form')).toHaveCount(0)
}

/** Width, height and the colour at the left edge, centre and right edge. */
const inspect = (page: Page, src: string) =>
  page.evaluate(async (url) => {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const colour = (x: number) => {
      const [r, g, b] = ctx.getImageData(x, canvas.height / 2, 1, 1).data
      return r > 180 ? 'red' : g > 180 ? 'green' : b > 180 ? 'blue' : 'other'
    }
    return {
      width: canvas.width,
      height: canvas.height,
      bands: [colour(4), colour(canvas.width / 2), colour(canvas.width - 5)],
    }
  }, src)

test('a photo is framed, uploaded on save, and deleted when removed', async ({
  page,
}) => {
  await editFirstMember(page)
  const uploads: Array<string> = []
  page.on('request', (request) => {
    if (String(request.headers()['content-type']).startsWith('multipart/')) {
      uploads.push(request.url())
    }
  })
  const form = page.locator('form')
  const preview = form.locator('img')
  const input = page.getByLabel('Photo file')
  const cropper = page.getByRole('dialog', { name: 'Frame the photo' })

  // Cancelling the cropper changes nothing.
  await input.setInputFiles(photoFile())
  await expect(cropper).toBeVisible()
  await cropper.getByRole('button', { name: 'Cancel' }).click()
  await expect(cropper).toBeHidden()
  await expect(preview).toHaveAttribute('src', '/avatars/female.svg')

  // Zoom in on the middle, so only the green band is inside the frame.
  await input.setInputFiles(photoFile())
  await expect(cropper.getByRole('button', { name: 'Use photo' })).toBeEnabled()
  await cropper.getByRole('slider', { name: 'Zoom' }).fill('3')
  await cropper.getByRole('button', { name: 'Use photo' }).click()
  await expect(cropper).toBeHidden()
  await expect(preview).toHaveAttribute('src', /^blob:/)
  await expect(form.getByText('It uploads when you save.')).toBeVisible()
  expect(uploads, 'nothing is uploaded before Save').toHaveLength(0)

  await save(page)
  const saved = page.getByRole('main').locator('li img').first()
  await expect(saved).toHaveAttribute('src', /^\/uploads\/[0-9a-f-]{36}$/)
  expect(uploads).toHaveLength(1)
  const url = (await saved.getAttribute('src')) ?? ''

  const result = await inspect(page, url)
  expect(result.width).toBe(result.height)
  expect(result.width).toBeLessThanOrEqual(512)
  expect(result.bands).toEqual(['green', 'green', 'green'])

  // Removing the photo also deletes the stored file.
  await page.getByRole('button', { name: 'Edit' }).first().click()
  await page.getByRole('button', { name: 'Remove photo' }).click()
  await save(page)
  await expect(saved).toHaveAttribute('src', '/avatars/female.svg')
  await expect
    .poll(async () => (await page.request.get(url)).status())
    .toBe(404)
})

test('without a photo, the picture follows the chosen gender', async ({
  page,
}) => {
  await editFirstMember(page)
  const preview = page.locator('form img')
  await expect(page.getByRole('radio', { name: 'Female' })).toBeChecked()

  await page.getByText('Male', { exact: true }).click()
  await expect(preview).toHaveAttribute('src', '/avatars/male.svg')
  await save(page)
  const saved = page.getByRole('main').locator('li img').first()
  await expect(saved).toHaveAttribute('src', '/avatars/male.svg')

  // Put it back: later specs share this seeded family.
  await page.getByRole('button', { name: 'Edit' }).first().click()
  await expect(
    page.getByRole('radio', { name: 'Male', exact: true }),
  ).toBeChecked()
  await page.getByText('Female', { exact: true }).click()
  await save(page)
  await expect(saved).toHaveAttribute('src', '/avatars/female.svg')
})

test('the default framing keeps the centre square, and bad files are refused', async ({
  page,
}) => {
  await editFirstMember(page)
  const input = page.getByLabel('Photo file')

  await input.setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not a photo'),
  })
  await expect(page.getByRole('alert')).toHaveText('Choose a photo file.')

  await input.setInputFiles(photoFile())
  const cropper = page.getByRole('dialog', { name: 'Frame the photo' })
  await cropper.getByRole('button', { name: 'Use photo' }).click()
  const preview = page.locator('form img')
  await expect(preview).toHaveAttribute('src', /^blob:/)
  const src = await preview.getAttribute('src')
  // The 600px centre of a 900px-wide photo: a sliver of red and of blue.
  expect(await inspect(page, src ?? '')).toEqual({
    width: 512,
    height: 512,
    bands: ['red', 'green', 'blue'],
  })
})
