import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

/** The built site, served with the headers of deploy/headers.json. `npm run build` comes first. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: 3,
  timeout: 90_000,
  // a search takes seconds, in a browser on a busy machine tens of them
  expect: { timeout: 60_000 },
  use: { baseURL: `http://localhost:${PORT}`, locale: 'en-US', viewport: { width: 1280, height: 900 } },
  projects: [
    { name: 'chromium', use: { browserName: devices['Desktop Chrome'].defaultBrowserType } },
    { name: 'firefox', use: { browserName: devices['Desktop Firefox'].defaultBrowserType } },
    { name: 'webkit', use: { browserName: devices['Desktop Safari'].defaultBrowserType } },
  ],
  webServer: { command: `npx vite preview --port ${PORT} --strictPort`, port: PORT },
});
