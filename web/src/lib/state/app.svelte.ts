import { App as CapApp } from '@capacitor/app'
import type { Action } from '../core/matcher'
import { resolveLocale, translate, type Locale, type MessageKey } from '../i18n'
import {
  Criba,
  isDemo,
  type AllowEntry,
  type Counter,
  type Filter,
  type HistoryEntry,
  type ScreeningState,
  type Settings,
} from '../plugin'
import { runBack } from './back'

export type Tab = 'home' | 'filters' | 'allowlist' | 'history' | 'settings'

const RECENT = 5

class AppState {
  ready = $state(false)
  tab = $state<Tab>('home')
  screening = $state<ScreeningState>({ roleAvailable: false, roleHeld: false })
  filters = $state<Filter[]>([])
  allowlist = $state<AllowEntry[]>([])
  recent = $state<HistoryEntry[]>([])
  counter = $state<Counter>({ total: 0, since: Date.now() })
  settings = $state<Settings>({ hiddenAction: 'OFF', language: 'SYSTEM', theme: 'SYSTEM', onboardingDone: true })
  error = $state<string | null>(null)
  /** Cambia cada vez que el historial cambia, para que la pantalla de historial recargue. */
  historyVersion = $state(0)

  locale: Locale = $derived(resolveLocale(this.settings.language))
  readonly demo = isDemo

  t = (key: MessageKey, params?: Record<string, string | number>): string => translate(this.locale, key, params)

  async init(): Promise<void> {
    try {
      this.settings = await Criba.getSettings()
      await this.refreshAll()
    } catch (e) {
      this.fail(e)
    } finally {
      this.ready = true
    }
    // Al volver a la app (p. ej. tras el diálogo del rol o tras llamadas filtradas), recargar.
    if (!isDemo) {
      CapApp.addListener('resume', () => void this.refreshAll())
      // Atrás: cierra la ventana abierta; si no hay, vuelve a Inicio; desde Inicio, sale de la app.
      // Con un listener registrado, Capacitor ya no hace nada por su cuenta.
      CapApp.addListener('backButton', () => {
        if (runBack()) return
        if (this.tab !== 'home') {
          this.tab = 'home'
          return
        }
        void CapApp.minimizeApp()
      })
    }
  }

  async refreshAll(): Promise<void> {
    const [screening, filters, allow, recent, counter] = await Promise.all([
      Criba.getScreeningState(),
      Criba.listFilters(),
      Criba.listAllowlist(),
      Criba.listHistory({ limit: RECENT }),
      Criba.getCounter(),
    ])
    this.screening = screening
    this.filters = filters.filters
    this.allowlist = allow.entries
    this.recent = recent.entries
    this.counter = counter
    this.historyVersion++
  }

  async refreshHistorySummary(): Promise<void> {
    const [recent, counter] = await Promise.all([Criba.listHistory({ limit: RECENT }), Criba.getCounter()])
    this.recent = recent.entries
    this.counter = counter
    this.historyVersion++
  }

  fail(e: unknown): void {
    this.error = e instanceof Error ? e.message : String(e)
  }

  async run(fn: () => Promise<unknown>): Promise<boolean> {
    try {
      await fn()
      return true
    } catch (e) {
      this.fail(e)
      return false
    }
  }

  requestRole = () =>
    this.run(async () => {
      this.screening = await Criba.requestScreeningRole()
    })

  updateSettings = (patch: Partial<Settings>) =>
    this.run(async () => {
      this.settings = await Criba.updateSettings(patch)
    })

  addFilter = (digits: string, action: Action, note: string) =>
    this.run(async () => {
      await Criba.addFilter({ digits, action, note })
      this.filters = (await Criba.listFilters()).filters
    })

  updateFilter = (id: number, patch: { action?: Action; enabled?: boolean; note?: string }) =>
    this.run(async () => {
      await Criba.updateFilter({ id, ...patch })
      this.filters = (await Criba.listFilters()).filters
    })

  deleteFilter = (id: number) =>
    this.run(async () => {
      await Criba.deleteFilter({ id })
      this.filters = (await Criba.listFilters()).filters
    })

  addAllow = (number: string, note: string) =>
    this.run(async () => {
      await Criba.addAllowEntry({ number, note })
      this.allowlist = (await Criba.listAllowlist()).entries
    })

  deleteAllow = (id: number) =>
    this.run(async () => {
      await Criba.deleteAllowEntry({ id })
      this.allowlist = (await Criba.listAllowlist()).entries
    })
}

export const app = new AppState()
