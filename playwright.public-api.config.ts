import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "public-api.spec.ts",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3102",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile-api", use: { ...devices["Pixel 5"] } },
    { name: "desktop-api", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: [
    {
      command: "node scripts/mock-public-api.mjs",
      url: "http://127.0.0.1:3101/health",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3102",
      url: "http://127.0.0.1:3102",
      reuseExistingServer: false,
      env: {
        ...process.env,
        ESTM_BLOG_API_URL: "http://127.0.0.1:3101",
        NEXT_DIST_DIR: "test-results/public-api-next-cache",
      },
    },
  ],
});
