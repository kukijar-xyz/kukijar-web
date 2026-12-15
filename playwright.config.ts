import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:5178",
    browserName: "chromium",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node tests/fixtures/api.mjs",
      url: "http://127.0.0.1:9198/healthz",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --port 5178",
      url: "http://127.0.0.1:5178/explore",
      reuseExistingServer: false,
      env: {
        NODE_ENV: "development",
        APP_URL: "http://127.0.0.1:5178",
        GO_API_URL: "http://127.0.0.1:9198",
      },
    },
  ],
});
