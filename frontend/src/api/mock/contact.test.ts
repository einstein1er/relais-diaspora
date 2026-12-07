import { describe, it, expect } from 'vitest'
import { detectContactForTest } from './contact'

describe('détection de coordonnées dans les messages', () => {
  it('masque les numéros de téléphone', () => {
    expect(detectContactForTest('appelez-moi au 90 12 34 56')).toBe('numéro de téléphone')
    expect(detectContactForTest('mon tel +228 90 00 00 00')).toBe('numéro de téléphone')
  })
  it('masque les e-mails', () => {
    expect(detectContactForTest('ecris à afi@example.com')).toBe('e-mail')
  })
  it('laisse passer les messages normaux', () => {
    expect(detectContactForTest('Le prix est 25000 FCFA pour demain')).toBeNull()
    expect(detectContactForTest('RDV à 14h au marché')).toBeNull()
  })
})
