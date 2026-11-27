import { WebPlugin } from '@capacitor/core'
import { decide, isHidden, type Action } from '../core/matcher'
import type {
  AllowEntry,
  Counter,
  CribaPlugin,
  Filter,
  HistoryEntry,
  ScreeningState,
  Settings,
  SimulatedCall,
} from './definitions'

const KEY = 'criba-demo-v1'

interface DemoData {
  nextId: number
  roleHeld: boolean
  filters: Filter[]
  allowlist: AllowEntry[]
  history: HistoryEntry[]
  counter: Counter
  settings: Settings
}

function fresh(): DemoData {
  return {
    nextId: 1,
    roleHeld: false,
    filters: [],
    allowlist: [],
    history: [],
    counter: { total: 0, since: Date.now() },
    settings: { hiddenAction: 'OFF', language: 'SYSTEM', theme: 'SYSTEM', onboardingDone: false },
  }
}

/** Simulación del plugin nativo para la demo en el navegador. Guarda en localStorage. */
export class CribaWeb extends WebPlugin implements CribaPlugin {
  private data: DemoData

  constructor() {
    super()
    this.data = fresh()
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) this.data = { ...fresh(), ...JSON.parse(raw) }
    } catch {
      // Sin almacenamiento disponible: la demo funciona en memoria.
    }
  }

  private save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.data))
    } catch {
      // Ignorado: ver constructor.
    }
  }

  private id(): number {
    return this.data.nextId++
  }

  async getScreeningState(): Promise<ScreeningState> {
    return { roleAvailable: true, roleHeld: this.data.roleHeld }
  }

  async requestScreeningRole(): Promise<ScreeningState> {
    this.data.roleHeld = true
    this.save()
    return this.getScreeningState()
  }

  async listFilters(): Promise<{ filters: Filter[] }> {
    return { filters: [...this.data.filters].sort((a, b) => a.digits.localeCompare(b.digits)) }
  }

  async addFilter(o: { digits: string; action: Action; note: string }): Promise<Filter> {
    if (this.data.filters.some((f) => f.digits === o.digits)) throw new Error('DUPLICATE')
    const f: Filter = { id: this.id(), digits: o.digits, action: o.action, enabled: true, note: o.note, created: Date.now() }
    this.data.filters.push(f)
    this.save()
    return f
  }

  async updateFilter(o: { id: number; action?: Action; enabled?: boolean; note?: string }): Promise<Filter> {
    const f = this.data.filters.find((x) => x.id === o.id)
    if (!f) throw new Error('NOT_FOUND')
    if (o.action !== undefined) f.action = o.action
    if (o.enabled !== undefined) f.enabled = o.enabled
    if (o.note !== undefined) f.note = o.note
    this.save()
    return f
  }

  async deleteFilter(o: { id: number }): Promise<void> {
    this.data.filters = this.data.filters.filter((f) => f.id !== o.id)
    this.save()
  }

  async listAllowlist(): Promise<{ entries: AllowEntry[] }> {
    return { entries: [...this.data.allowlist].sort((a, b) => a.number.localeCompare(b.number)) }
  }

  async addAllowEntry(o: { number: string; note: string }): Promise<AllowEntry> {
    if (this.data.allowlist.some((e) => e.number === o.number)) throw new Error('DUPLICATE')
    const e: AllowEntry = { id: this.id(), number: o.number, note: o.note, created: Date.now() }
    this.data.allowlist.push(e)
    this.save()
    return e
  }

  async deleteAllowEntry(o: { id: number }): Promise<void> {
    this.data.allowlist = this.data.allowlist.filter((e) => e.id !== o.id)
    this.save()
  }

  async listHistory(o: { limit: number; beforeId?: number }): Promise<{ entries: HistoryEntry[] }> {
    const sorted = [...this.data.history].sort((a, b) => b.id - a.id)
    const from = o.beforeId == null ? sorted : sorted.filter((e) => e.id < o.beforeId!)
    return { entries: from.slice(0, o.limit) }
  }

  async deleteHistoryEntries(o: { ids: number[] }): Promise<{ deleted: number }> {
    const before = this.data.history.length
    const ids = new Set(o.ids)
    this.data.history = this.data.history.filter((e) => !ids.has(e.id))
    this.save()
    return { deleted: before - this.data.history.length }
  }

  async deleteHistoryBetween(o: { from: number; to: number }): Promise<{ deleted: number }> {
    const before = this.data.history.length
    this.data.history = this.data.history.filter((e) => e.time < o.from || e.time >= o.to)
    this.save()
    return { deleted: before - this.data.history.length }
  }

  async clearHistory(o: { resetCounter: boolean }): Promise<void> {
    this.data.history = []
    if (o.resetCounter) this.data.counter = { total: 0, since: Date.now() }
    this.save()
  }

  async getCounter(): Promise<Counter> {
    return { ...this.data.counter }
  }

  async getSettings(): Promise<Settings> {
    return { ...this.data.settings }
  }

  async updateSettings(o: Partial<Settings>): Promise<Settings> {
    this.data.settings = { ...this.data.settings, ...o }
    this.save()
    return this.getSettings()
  }

  async simulateIncomingCall(o: { rawNumber: string | null }): Promise<SimulatedCall> {
    const allow = this.data.allowlist.map((e) => e.number)
    const d = decide(o.rawNumber, this.data.filters, allow, this.data.settings.hiddenAction)
    // Igual que en Android: sin el rol de filtrado, la llamada no pasa por Criba.
    if (!this.data.roleHeld) return { ...d, verdict: 'ALLOW' }
    if (d.verdict !== 'ALLOW') {
      this.data.history.push({
        id: this.id(),
        time: Date.now(),
        number: d.number ?? '',
        rawNumber: isHidden(o.rawNumber) ? '' : (o.rawNumber ?? '').trim(),
        reason: d.reason === 'HIDDEN' ? 'HIDDEN' : 'FILTER',
        filter: d.filter ?? '',
        action: d.verdict,
      })
      this.data.counter.total++
      this.save()
    }
    return d
  }
}

