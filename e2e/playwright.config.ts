import { defineConfig, devices } from '@playwright/test';

const marketingURL = process.env.E2E_MARKETING_URL ?? 'http://127.0.0.1:4173';
const workspaceURL = process.env.E2E_WORKSPACE_URL ?? 'http://127.0.0.1:5173';
const mobileWebURL = process.env.E2E_MOBILE_WEB_URL ?? 'http://127.0.0.1:8082';

export default defineConfig({
  testDir: './tests',
  testMatch: /.*\.ui\.spec\.ts$/,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'marketing',
      testMatch: /.*\.marketing\.ui\.spec\.ts$/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: marketingURL,
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'workspace',
      testMatch: /.*\.workspace\.ui\.spec\.ts$/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: workspaceURL,
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'mobile',
      testMatch: /.*\.mobile\.ui\.spec\.ts$/,
      use: {
        ...devices['Pixel 5'],
        baseURL: mobileWebURL,
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: 'cross-surface',
      testMatch: /.*\.cross\.ui\.spec\.ts$/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: marketingURL,
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
