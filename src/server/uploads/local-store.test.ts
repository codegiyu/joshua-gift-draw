import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createLocalStore } from './local-store'

let root: string
let directory: string

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'gift-uploads-'))
  directory = join(root, 'uploads')
  await writeFile(join(root, 'outside.txt'), 'secret')
})
afterAll(() => rm(root, { recursive: true, force: true }))

describe('local photo store', () => {
  it('stores, reads back and removes a photo', async () => {
    const store = createLocalStore(directory)
    const url = await store.put(new Uint8Array([1, 2, 3]))
    expect(url).toMatch(/^\/uploads\/[0-9a-f-]{36}$/)
    const id = url.split('/').pop() ?? ''
    expect(await store.read(id)).toEqual(new Uint8Array([1, 2, 3]))

    await store.remove(url)
    expect(await store.read(id)).toBeNull()
  })

  it('refuses anything that could escape its folder', async () => {
    const store = createLocalStore(directory)
    expect(await store.read('../outside.txt')).toBeNull()
    expect(await store.read('..%2Foutside.txt')).toBeNull()
    await store.remove('/uploads/../outside.txt')
    expect(await readdir(root)).toContain('outside.txt')
  })

  it('ignores links it did not create', async () => {
    const store = createLocalStore(directory)
    await expect(
      store.remove('https://cdn.example.com/a.webp'),
    ).resolves.toBeUndefined()
  })
})
