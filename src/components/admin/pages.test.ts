import { describe, expect, it } from 'vitest'
import { adminPage } from './pages'

describe('adminPage', () => {
  it('matches each section, with or without a trailing slash', () => {
    expect(adminPage('/admin').label).toBe('Overview')
    expect(adminPage('/admin/').label).toBe('Overview')
    expect(adminPage('/admin/members').label).toBe('Members')
    expect(adminPage('/admin/audit/').label).toBe('Audit log')
  })

  it('falls back to Overview', () => {
    expect(adminPage('/admin/unknown').label).toBe('Overview')
  })
})
