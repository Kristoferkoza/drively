import { defineConfig } from "@playwright/test";

// E2E/browser-QA config for the local Drively web app. Artifacts land in the
// gitignored .claude/runtime directory so agent runs never commit screenshots,
// traces, or reports.
export default defineConfig({
  testDir: "e2e",
  outputDir: ".claude/runtime/playwright/test-results",
  // Two sign-ins for the whole run rather than one per spec (L26-HYG-19). Login
  // is throttled at 10/min per address and 5/min per account, so sixty three of
  // them inside a few minutes made the suite fail on `waitForURL` across dozens
  // of unrelated screens and read as a mass regression.
  globalSetup: "./e2e/auth-state.ts",
  fullyParallel: true,
  // The ceiling of the local stack, measured on 2026-09-05 (QA-14) after
  // SCOPE-01 and QA-16 had removed the rate-limit failures that used to pass
  // for isolation problems. Six workers (the default on twelve cores) make
  // the dev backend answer in seconds (a learner card 3 s, the school
  // documents list 32 s) and the specs that walk several panel pages hit the
  // 30 s test timeout without a single assertion failing. Three workers run
  // the suite in 2.5 min with the same result as one worker in 4.3 min, twice
  // in a row. A faster backend moves this number; measure before raising it.
  workers: 3,
  // The panel sweep opens all 126 panel addresses on a phone and both of them
  // again per theme, which is eight minutes holding two of the three workers.
  // Left in the default run it starved the rest of the suite: the enrolment
  // print spec timed out on navigation while the sweep had the backend, and the
  // whole run went from 2.5 to 10.8 minutes. It is an audit rather than a
  // regression gate, so it answers when asked:
  //   DRIVELY_E2E_SWEEP=1 node scripts/claude/web-e2e.mjs e2e/panel-sweep.spec.ts
  grepInvert: process.env.DRIVELY_E2E_SWEEP ? undefined : /@sweep/,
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
