// Lógica de filtros de Criba. Debe comportarse igual que Matcher.kt (Android):
// ambas se prueban contra shared/test-vectors.json.

export type Action = 'REJECT' | 'SILENCE'
export type HiddenAction = 'OFF' | Action
export type Verdict = 'ALLOW' | Action
export type Reason = 'FILTER' | 'HIDDEN' | 'HIDDEN_OFF' | 'ALLOWLIST' | 'NO_MATCH' | 'NOT_NATIONAL'
export type RangeKind = 'COMMERCIAL' | 'FREEPHONE' | 'MOBILE' | 'LANDLINE' | 'OTHER'

export const MIN_DIGITS = 3
export const NUMBER_LENGTH = 9

export interface FilterRule {
  digits: string
  action: Action
  enabled: boolean
}

export interface Decision {
  verdict: Verdict
  reason: Reason
  /** Cifras del filtro que coincidió, si lo hubo. */
  filter: string | null
  /** Número nacional de 9 cifras, o null si era oculto o no nacional. */
  number: string | null
}

const SEPARATORS = /[\s\-.()/]/g

/** Devuelve true si la llamada no trae número (oculto, privado o desconocido). */
export function isHidden(raw: string | null | undefined): boolean {
  return raw == null || raw.trim() === ''
}

/**
 * Convierte el número entrante a su forma nacional de 9 cifras.
 * Devuelve null si no es un número español de 9 cifras.
 */
export function normalize(raw: string | null | undefined): string | null {
  if (raw == null) return null
  let s = raw.trim()
  if (s.toLowerCase().startsWith('tel:')) s = s.slice(4)
  s = s.replace(SEPARATORS, '')
  if (s.startsWith('+34')) s = s.slice(3)
  else if (s.startsWith('0034')) s = s.slice(4)
  else if (s.length === 11 && s.startsWith('34')) s = s.slice(2)
  return /^\d{9}$/.test(s) ? s : null
}

export function decide(
  raw: string | null | undefined,
  filters: readonly FilterRule[],
  allowlist: readonly string[],
  hiddenAction: HiddenAction,
): Decision {
  if (isHidden(raw)) {
    return hiddenAction === 'OFF'
      ? { verdict: 'ALLOW', reason: 'HIDDEN_OFF', filter: null, number: null }
      : { verdict: hiddenAction, reason: 'HIDDEN', filter: null, number: null }
  }
  const number = normalize(raw)
  if (number == null) return { verdict: 'ALLOW', reason: 'NOT_NATIONAL', filter: null, number: null }
  if (allowlist.includes(number)) return { verdict: 'ALLOW', reason: 'ALLOWLIST', filter: null, number }

  let best: FilterRule | null = null
  for (const f of filters) {
    if (f.enabled && number.startsWith(f.digits) && (best == null || f.digits.length > best.digits.length)) {
      best = f
    }
  }
  if (best == null) return { verdict: 'ALLOW', reason: 'NO_MATCH', filter: null, number }
  return { verdict: best.action, reason: 'FILTER', filter: best.digits, number }
}

export interface Range {
  from: string
  to: string
  count: number
  kind: RangeKind
}

export function isValidFilterDigits(digits: string): boolean {
  return /^\d+$/.test(digits) && digits.length >= MIN_DIGITS && digits.length <= NUMBER_LENGTH
}

export function rangeKind(digits: string): RangeKind {
  if (digits.startsWith('400')) return 'COMMERCIAL'
  if (digits.startsWith('800') || digits.startsWith('900')) return 'FREEPHONE'
  const first = digits[0]
  if (first === '6' || first === '7') return 'MOBILE'
  if (first === '8' || first === '9') return 'LANDLINE'
  return 'OTHER'
}

/** Rango de números que bloquea un filtro, o null si el filtro no es válido. */
export function rangeOf(digits: string): Range | null {
  if (!isValidFilterDigits(digits)) return null
  const pad = NUMBER_LENGTH - digits.length
  return {
    from: digits + '0'.repeat(pad),
    to: digits + '9'.repeat(pad),
    count: 10 ** pad,
    kind: rangeKind(digits),
  }
}

export type FilterError = 'NOT_DIGITS' | 'TOO_SHORT' | 'TOO_LONG' | 'DUPLICATE'
export type FilterWarning =
  | 'REDUNDANT'
  | 'OVERRIDES_SHORTER'
  | 'CONTAINS_LONGER'
  | 'ALLOWLIST_IN_RANGE'
  | 'PERSONAL_RANGE'

export interface FilterValidation {
  errors: FilterError[]
  warnings: FilterWarning[]
  /** Filtros más cortos que contienen al nuevo. */
  shorter: FilterRule[]
  /** Filtros más largos contenidos en el nuevo. */
  longer: FilterRule[]
  /** Números de la lista blanca dentro del rango. */
  allowlisted: string[]
}

/**
 * Valida un filtro nuevo (o editado) frente a los existentes.
 * Al editar, pasa `filters` sin el propio filtro.
 */
export function validateFilter(
  digits: string,
  action: Action,
  filters: readonly FilterRule[],
  allowlist: readonly string[],
): FilterValidation {
  const result: FilterValidation = { errors: [], warnings: [], shorter: [], longer: [], allowlisted: [] }
  if (!/^\d*$/.test(digits)) result.errors.push('NOT_DIGITS')
  else if (digits.length < MIN_DIGITS) result.errors.push('TOO_SHORT')
  else if (digits.length > NUMBER_LENGTH) result.errors.push('TOO_LONG')
  else if (filters.some((f) => f.digits === digits)) result.errors.push('DUPLICATE')
  if (result.errors.length > 0) return result

  result.shorter = filters.filter((f) => f.digits.length < digits.length && digits.startsWith(f.digits))
  result.longer = filters.filter((f) => f.digits.length > digits.length && f.digits.startsWith(digits))
  result.allowlisted = allowlist.filter((n) => n.startsWith(digits))

  // El filtro más corto que manda sobre este rango es el más largo de los que lo contienen.
  const parent = result.shorter.reduce<FilterRule | null>(
    (best, f) => (best == null || f.digits.length > best.digits.length ? f : best),
    null,
  )
  if (parent != null) result.warnings.push(parent.action === action ? 'REDUNDANT' : 'OVERRIDES_SHORTER')
  if (result.longer.length > 0) result.warnings.push('CONTAINS_LONGER')
  if (result.allowlisted.length > 0) result.warnings.push('ALLOWLIST_IN_RANGE')
  const kind = rangeKind(digits)
  if (kind === 'MOBILE' || kind === 'LANDLINE') result.warnings.push('PERSONAL_RANGE')
  return result
}

export type AllowlistError = 'NOT_FULL_NUMBER' | 'DUPLICATE'

export function validateAllowlistEntry(
  input: string,
  allowlist: readonly string[],
): { number: string | null; errors: AllowlistError[] } {
  const number = normalize(input)
  if (number == null) return { number: null, errors: ['NOT_FULL_NUMBER'] }
  return { number, errors: allowlist.includes(number) ? ['DUPLICATE'] : [] }
}
