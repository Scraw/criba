import type { Language } from '../plugin'
import { en } from './en'
import { es, type MessageKey } from './es'

export type Locale = 'es' | 'en'
export type { MessageKey }

const catalogs: Record<Locale, Record<MessageKey, string>> = { es, en }

/** Español si el sistema está en español; si no, inglés. */
export function systemLocale(languages: readonly string[] = navigator.languages ?? [navigator.language]): Locale {
  const first = languages[0] ?? 'es'
  return first.toLowerCase().startsWith('es') ? 'es' : 'en'
}

export function resolveLocale(setting: Language): Locale {
  if (setting === 'ES') return 'es'
  if (setting === 'EN') return 'en'
  return systemLocale()
}

export function translate(locale: Locale, key: MessageKey, params: Record<string, string | number> = {}): string {
  const text = catalogs[locale][key] ?? key
  return text.replace(/\{(\w+)\}/g, (_, name: string) => (name in params ? String(params[name]) : `{${name}}`))
}

export function formatCount(locale: Locale, n: number): string {
  return new Intl.NumberFormat(locale === 'es' ? 'es-ES' : 'en-GB', { useGrouping: true }).format(n)
}

/** 400123456 → 400 123 456 */
export function formatNumber(n: string): string {
  return n.length === 9 ? `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}` : n
}

export function formatDate(locale: Locale, ms: number): string {
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-GB', { dateStyle: 'medium' }).format(ms)
}

export function formatTime(locale: Locale, ms: number): string {
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-GB', { timeStyle: 'short' }).format(ms)
}

export function formatDay(locale: Locale, ms: number): string {
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-ES' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(ms)
}
