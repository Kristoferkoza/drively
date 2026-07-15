import { defineConfig } from "@playwright/test";

// E2E/browser-QA config for the local Drively web app. Artifacts land in the
// gitignored .claude/runtime directory so agent runs never commit screenshots,
// traces, or reports.
export default defineConfig({
  testDir: "e2e",
  outputDir: ".claude/runtime/playwright/test-results",
  fullyParallel: true,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: ".claude/runtime/playwright/report", open: "never" }],
  ],
  use: {
    baseURL: process.env.DRIVELY_WEB_URL ?? "http://localhost:3001",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1280, height: 720 },
  },
});
