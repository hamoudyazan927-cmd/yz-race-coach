import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e', timeout: 40_000, workers: process.env.CI ? 3 : 8, fullyParallel: true, retries: 0, reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4175', locale: 'ar-SA', timezoneId: 'Asia/Riyadh', trace: 'off',
    // Keeps fake-clock tests fast; tests/e2e/motion.spec.ts covers the animations themselves.
    contextOptions: { reducedMotion: 'reduce' } },
  webServer: { command: 'npx vite preview --port 4175 --strictPort --host 127.0.0.1', url: 'http://127.0.0.1:4175', reuseExistingServer: true },
  projects: [
    { name: 'chromium', use: { ...devices['Pixel 7'] } },
    // WebKit is the closest engine to iOS here. It does not prove the app works on a real iPhone.
    { name: 'webkit', use: { ...devices['iPhone 13'] } },
  ],
});
