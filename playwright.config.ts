import { defineConfig } from "@playwright/test";

export default defineConfig({
    snapshotPathTemplate: "{testDir}/../.visual-output/{arg}{ext}",
    testDir: "tests/browser",
    fullyParallel: false,
    workers: 1,
    use: {
        baseURL: "http://127.0.0.1:5178",
        browserName: "chromium",
        trace: "retain-on-failure",
        // A service worker hides requests from page.route(); offline.spec.ts turns it back on.
        serviceWorkers: "block",
    },
    webServer: [
        {
            command: "node tests/fixtures/api.mjs",
            url: "http://127.0.0.1:9298/healthz",
            reuseExistingServer: false,
        },
        {
            command: "npm run build && npm run start",
            url: "http://127.0.0.1:5178/explore",
            reuseExistingServer: false,
            env: {
                NODE_ENV: "production",
                VITE_POSTHOG_KEY: "",
                PORT: "5178",
                HOST: "127.0.0.1",
                APP_URL: "http://127.0.0.1:5178",
                API_URL: "http://127.0.0.1:9298",
            },
        },
    ],
});
