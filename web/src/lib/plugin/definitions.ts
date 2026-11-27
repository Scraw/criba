import type { Action, HiddenAction, Reason, Verdict } from '../core/matcher'

export type Language = 'SYSTEM' | 'ES' | 'EN'
export type Theme = 'SYSTEM' | 'LIGHT' | 'DARK'

export interface Filter {
  id: number
  digits: string
  action: Action
  enabled: boolean
  note: string
  /** Milisegundos desde epoch. */
  created: number
}

export interface AllowEntry {
  id: number
  number: string
  note: string
  created: number
}

export interface HistoryEntry {
  id: number
  /** Milisegundos desde epoch. */
  time: number
  /** Número nacional de 9 cifras; vacío si era oculto. */
  number: string
  /** Número tal como llegó. */
  rawNumber: string
  reason: 'FILTER' | 'HIDDEN'
  /** Cifras del filtro que coincidió (copia, por si se borra el filtro). */
  filter: string
  action: Action
}

export interface Counter {
  total: number
  /** Desde cuándo cuenta, en milisegundos desde epoch. */
  since: number
}

export interface Settings {
  hiddenAction: HiddenAction
  language: Language
  theme: Theme
  onboardingDone: boolean
}

export interface ScreeningState {
  /** El sistema permite pedir el rol de filtrado (Android 10+). */
  roleAvailable: boolean
  /** Criba tiene el rol de filtrado de llamadas. */
  roleHeld: boolean
}

export interface SimulatedCall {
  verdict: Verdict
  reason: Reason
  filter: string | null
  number: string | null
}

/** Puente entre la interfaz y el código nativo (o su simulación en el navegador). */
export interface CribaPlugin {
  getScreeningState(): Promise<ScreeningState>
  requestScreeningRole(): Promise<ScreeningState>

  listFilters(): Promise<{ filters: Filter[] }>
  addFilter(options: { digits: string; action: Action; note: string }): Promise<Filter>
  updateFilter(options: { id: number; action?: Action; enabled?: boolean; note?: string }): Promise<Filter>
  deleteFilter(options: { id: number }): Promise<void>

  listAllowlist(): Promise<{ entries: AllowEntry[] }>
  addAllowEntry(options: { number: string; note: string }): Promise<AllowEntry>
  deleteAllowEntry(options: { id: number }): Promise<void>

  /** Historial, del más reciente al más antiguo. */
  listHistory(options: { limit: number; beforeId?: number }): Promise<{ entries: HistoryEntry[] }>
  deleteHistoryEntries(options: { ids: number[] }): Promise<{ deleted: number }>
  /** Borra las entradas con from <= time < to. */
  deleteHistoryBetween(options: { from: number; to: number }): Promise<{ deleted: number }>
  clearHistory(options: { resetCounter: boolean }): Promise<void>
  getCounter(): Promise<Counter>

  getSettings(): Promise<Settings>
  updateSettings(options: Partial<Settings>): Promise<Settings>

  /** Solo en la demo web: simula una llamada entrante. */
  simulateIncomingCall(options: { rawNumber: string | null }): Promise<SimulatedCall>
}
