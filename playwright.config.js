import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:5298";

export default defineConfig({
  testDir: "./tests/ui",
  use: {
    baseURL,
    viewport: { width: 412, height: 680 },
    hasTouch: true,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev -- --port 5298",
    url: baseURL,
  },
});
