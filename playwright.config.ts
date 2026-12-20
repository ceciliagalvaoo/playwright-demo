import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,                              // tests of one file also run in parallel
  forbidOnly: !!process.env.CI,                     // fail the CI run if somebody left a test.only
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: 'http://localhost:3000',               // page.goto('/') means http://localhost:3000/
    trace: 'on-first-retry',                        // record a trace when a test is retried
    screenshot: 'only-on-failure',
  },

  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    { name: 'chromium', use: { ...devices['Desktop Chrome'],  storageState: 'playwright/.auth/user.json' }, dependencies: ['setup'] },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'], storageState: 'playwright/.auth/user.json' }, dependencies: ['setup'] },
    { name: 'webkit',   use: { ...devices['Desktop Safari'],  storageState: 'playwright/.auth/user.json' }, dependencies: ['setup'] },
    { name: 'mobile',   use: { ...devices['Pixel 7'],         storageState: 'playwright/.auth/user.json' }, dependencies: ['setup'] },
  ],

  // Playwright starts the site for you, and stops it afterwards
  webServer: {
    command: 'node server.js',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
