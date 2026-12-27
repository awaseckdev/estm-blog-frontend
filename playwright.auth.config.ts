import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "auth.spec.ts",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3104",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "mobile-auth", use: { ...devices["Pixel 5"] } },
    { name: "desktop-auth", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: [
    {
      command: "node scripts/mock-auth-api.mjs",
      url: "http://127.0.0.1:3103/health",
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3104",
      url: "http://127.0.0.1:3104",
      reuseExistingServer: false,
      env: {
        ...process.env,
        ESTM_BLOG_API_URL: "http://127.0.0.1:3103",
        NEXT_DIST_DIR: "test-results/auth-next-cache",
      },
    },
  ],
});
