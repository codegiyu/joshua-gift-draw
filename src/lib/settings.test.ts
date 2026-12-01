import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, parseSettings } from './settings'

describe('parseSettings', () => {
  it('starts with effects on and music off', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS)
    expect(DEFAULT_SETTINGS).toMatchObject({ sound: true, music: false })
  })

  it('keeps a phone muted that used the old mute button', () => {
    expect(parseSettings(null, '1').sound).toBe(false)
    // A newer, explicit choice wins over the old key.
    expect(parseSettings('{"sound":true}', '1').sound).toBe(true)
  })

  it('keeps valid values and ignores the rest', () => {
    expect(
      parseSettings('{"music":true,"calm":"yes","volume":35,"extra":1}'),
    ).toEqual({ ...DEFAULT_SETTINGS, music: true, volume: 35 })
  })

  it('clamps volume to 0–100', () => {
    expect(parseSettings('{"volume":900}').volume).toBe(100)
    expect(parseSettings('{"volume":-3}').volume).toBe(0)
    expect(parseSettings('{"volume":"loud"}').volume).toBe(70)
  })

  it('never throws on junk', () => {
    for (const junk of ['', '{', 'null', '42', '"x"']) {
      expect(parseSettings(junk)).toEqual(DEFAULT_SETTINGS)
    }
  })
})
