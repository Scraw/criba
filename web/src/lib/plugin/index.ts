import { Capacitor, registerPlugin } from '@capacitor/core'
import type { CribaPlugin } from './definitions'

export * from './definitions'

export const Criba = registerPlugin<CribaPlugin>('Criba', {
  web: () => import('./web').then((m) => new m.CribaWeb()),
})

export const isDemo = !Capacitor.isNativePlatform()
