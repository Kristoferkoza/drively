import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-AN-07: the operational funnel and churn, next to the discovery one.
test("the analytics page shows the training funnel and churn", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/analityka");

  await expect(
    page.getByRole("heading", { name: "Od zapytania do egzaminu" }),
  ).toBeVisible();
  await expect(page.getByText("Pierwsza jazda")).toBeVisible();
  await expect(page.getByText("Egzamin państwowy")).toBeVisible();
  await expect(page.getByText("Przerwane kursy")).toBeVisible();
  // The inquiry step is a separate counter, not part of the cohort below it.
  await expect(page.getByText("osobny licznik")).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});
