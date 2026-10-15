import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-AN-06: pass rate split by instructor and category on the quality page.
test("the pass-rate page shows the instructor and category breakdown", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/opinie/zdawalnosc");

  await expect(page.getByText("Zdawalność według instruktora")).toBeVisible();
  await expect(page.getByText("Zdawalność według kategorii")).toBeVisible();

  expectNoPageErrors(telemetry);
});

// The demo school has two results, one of them an instructor's only attempt.
test("a rate from fewer than five results shows no percentage and the page names its period", async ({
  page,
}) => {
  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/opinie/zdawalnosc");

  const main = page.getByRole("main");
  await expect(
    main
      .getByText("Liczone dla całej szkoły. Podejścia z ostatnich 365 dni.")
      .first(),
  ).toBeVisible();

  const smallRows = main
    .locator("li")
    .filter({ hasText: /\d+ z [1-4] podejść/ });
  await expect(smallRows.first()).toBeVisible();
  for (const row of await smallRows.all()) {
    await expect(row).toContainText("za mało wyników");
    await expect(row).not.toContainText("%");
  }
});

// AUDPO-07. The learner named in an attempt was plain text, so checking on them
// meant searching the roster by hand.
test("a learner named in the exam attempts opens their student card", async ({
  page,
}) => {
  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/opinie/zdawalnosc");

  const learner = page
    .getByRole("main")
    .locator('a[href*="/kursanci/"]:visible')
    .first();
  await expect(learner).toBeVisible();
  const name = (await learner.textContent())?.trim();
  await learner.click();

  await page.waitForURL(/\/kursanci\/[0-9a-f-]{36}/);
  await expect(page.getByRole("main")).toContainText(name ?? "");
});
