import { defineConfig, devices } from '@playwright/test'
const port = 4173
export default defineConfig({
  testDir: 'e2e', timeout: 60_000, fullyParallel: true, workers: 3, reporter: 'line', forbidOnly: !!process.env.CI,
  use: { baseURL: `http://localhost:${port}/diamond-iq/`, channel: process.env.CI ? undefined : 'chrome', trace: 'retain-on-failure' },
  projects: [{ name: 'setup', testMatch: /setup\.ts/, use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' } }, { name: 'desktop', dependencies: ['setup'], use: { ...devices['Desktop Chrome'], channel: process.env.CI ? undefined : 'chrome' } }, { name: 'phone', dependencies: ['setup'], use: { ...devices['Pixel 7'], channel: process.env.CI ? undefined : 'chrome' } }],
  webServer: { command: `npx vite preview --port ${port} --strictPort`, url: `http://localhost:${port}/diamond-iq/`, reuseExistingServer: true },
})
