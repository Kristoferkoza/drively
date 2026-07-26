import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-FIN-03 + L26-FIN-04: hours per instructor on their own tab, so that
// "rozliczenie" stops meaning three different things at once.
test("the instructor payouts tab reports hours and amounts", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/finanse/instruktorzy");

  await expect(page.getByText("Rozliczenie instruktorów")).toBeVisible();
  // The Drively payouts tab is a different page with a different name.
  await expect(
    page.getByRole("link", { name: "Wypłaty z Drively" }),
  ).toBeVisible();
  // The owner sees money, so the money columns must be there.
  await expect(
    page.getByRole("columnheader", { name: "Do wypłaty" }),
  ).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
