import { existsSync } from 'node:fs'
import { chromium } from '@playwright/test'
export const launchOptions = {
  executablePath:
    process.env.STUDIO_BROWSER ||
    (existsSync(chromium.executablePath())
      ? undefined
      : ['/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync)),
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
}
