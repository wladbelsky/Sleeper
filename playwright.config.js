// Playwright Test config — run in the Playwright Docker image (tools/test.ps1 locally, GitHub Actions in CI)
const { defineConfig } = require('@playwright/test');

// GPU=1: drawn by the graphics card (Windows without Docker, Direct3D), twice as fast; else by the processor, the
// same on every machine
const GPU = !!process.env.GPU;

module.exports = defineConfig({
  testDir: 'tests',
  timeout: 5 * 60 * 1000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI
    ? [['list'], ['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:8781',
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    timezoneId: 'UTC',
    locale: 'en-GB',
    trace: 'retain-on-failure',
    browserName: 'chromium',
    launchOptions: {
      args: GPU
        ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
        : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  webServer: {
    command: 'node tests/support/serve.js 8781',
    url: 'http://127.0.0.1:8781/index.html',
    reuseExistingServer: !process.env.CI,
  },
});
