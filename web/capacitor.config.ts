import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'io.github.scraw.criba',
  appName: 'Criba',
  webDir: 'dist',
  android: {
    path: '../android',
  },
}

export default config
