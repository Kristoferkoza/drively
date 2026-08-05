import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { trackPageTelemetry } from "./helpers";

// L26-AN-06: pass rate split by instructor and category on the quality page.
test("the pass-rate page shows the instructor and category breakdown", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/opinie/zdawalnosc");

  await expect(page.getByText("Zdawalność według instruktora")).toBeVisible();
  await expect(page.getByText("Zdawalność według kategorii")).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
