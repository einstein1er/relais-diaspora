import { describe, it, expect } from 'vitest'
import { formatXof, formatDate, timeAgo } from '@/lib/format'

describe('formatXof', () => {
  it('formate les montants en FCFA avec séparateur de milliers', () => {
    expect(formatXof(25000)).toBe('25 000 FCFA')
    expect(formatXof(0)).toBe('0 FCFA')
    expect(formatXof(null)).toBe('—')
    expect(formatXof(undefined)).toBe('—')
  })
})

describe('formatDate / timeAgo', () => {
  it('formate une date ISO', () => {
    expect(formatDate('2025-01-15T10:00:00Z')).toContain('2025')
    expect(formatDate(null)).toBe('—')
  })
  it('calcule le temps relatif', () => {
    const recent = new Date(Date.now() - 30 * 60000).toISOString()
    expect(timeAgo(recent)).toBe('il y a 30 min')
    expect(timeAgo(new Date().toISOString())).toBe("à l'instant")
  })
})
