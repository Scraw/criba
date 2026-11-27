import { describe, expect, it } from 'vitest'
import { en } from './en'
import { es } from './es'
import { formatCount, formatNumber, systemLocale, translate } from './index'

describe('i18n', () => {
  it('en tiene las mismas claves que es', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort())
  })
  it('los marcadores coinciden entre idiomas', () => {
    const marks = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort()
    for (const k of Object.keys(es) as (keyof typeof es)[]) expect(marks(en[k]), k).toEqual(marks(es[k]))
  })
  it('elige español solo si el sistema está en español', () => {
    expect(systemLocale(['es-ES'])).toBe('es')
    expect(systemLocale(['es'])).toBe('es')
    expect(systemLocale(['ca-ES', 'es-ES'])).toBe('en')
    expect(systemLocale(['en-US'])).toBe('en')
    expect(systemLocale(['fr-FR'])).toBe('en')
  })
  it('sustituye parámetros', () => {
    expect(translate('es', 'filters.range', { from: '1', to: '2' })).toBe('Del 1 al 2')
  })
  it('formatea cantidades y números', () => {
    expect(formatCount('es', 1000000)).toBe('1.000.000')
    expect(formatCount('en', 1000000)).toBe('1,000,000')
    expect(formatNumber('400123456')).toBe('400 123 456')
  })
})
