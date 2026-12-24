import { expect, test } from "@playwright/test";
import { demoStudent, trackPageTelemetry } from "./helpers";

// Canonical logged-in flow for the demo student account (committed seed data).
// Requires a running backend with seeded demo users; run through
// `node scripts/claude/dev-env.mjs start` first.

test("demo learner logs in and sees the home page", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await page.goto("/logowanie");
  await page
    .getByRole("textbox", { name: "Adres e-mail" })
    .fill(demoStudent.email);
  await page.getByRole("textbox", { name: "Hasło" }).fill(demoStudent.password);
  await page.getByRole("button", { name: /zaloguj/i }).click();
  await page.waitForURL(/strona-glowna/, { timeout: 20000 });
  await expect(page.locator("body")).not.toBeEmpty();
  const authErrors = telemetry.failedRequests.filter(
    (entry) => !entry.includes("401"),
  );
  expect(
    authErrors,
    `Nieudane requesty po zalogowaniu:\n${authErrors.join("\n")}`,
  ).toEqual([]);
});
