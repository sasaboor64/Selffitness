import { defineConfig, devices } from '@playwright/test';

// Tests run against the built site under a sub-path, which also proves every link respects it.
const base = '/Selffitness/';
const origin = 'http://localhost:4329';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: { ...devices['Pixel 7'], baseURL: origin + base },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4329 --ignore-lock',
    env: { SITE_BASE: base },
    url: origin + base,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
