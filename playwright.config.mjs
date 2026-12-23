import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  workers: 2,
  timeout: 60000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'https://dev.jade-studio.ca/',
    channel: process.env.PW_CHANNEL || 'chrome',
    serviceWorkers: 'block',
    screenshot: 'only-on-failure',
    actionTimeout: 8000,
  },
  projects: [
    ['desktop-fr', 'fr-CA', 1440],
    ['mobile-en', 'en-US', 390],
    ['mobile-es', 'es-MX', 360],
  ].map(([name, locale, width]) => ({
    name,
    use: {
      locale,
      viewport: { width, height: 900 },
      isMobile: width < 600,
      hasTouch: width < 600,
    },
  })),
})
