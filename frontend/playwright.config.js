import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4174';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL },
  webServer: {
    command: 'npm run build && cd .. && python -m frontend.e2e.serve',
    url: `${baseURL}/api/tickets`,
    gracefulShutdown: { signal: 'SIGINT', timeout: 1000 },
  },
});
