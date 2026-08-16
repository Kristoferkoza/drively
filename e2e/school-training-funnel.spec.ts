import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-AN-07: the operational funnel and churn, next to the discovery one.
test("the analytics page shows the training funnel and churn", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/analityka");

  await expect(
    page.getByRole("heading", { name: "Od zapytania do egzaminu" }),
  ).toBeVisible();
  await expect(page.getByText("Pierwsza jazda")).toBeVisible();
  await expect(page.getByText("Egzamin państwowy")).toBeVisible();
  await expect(page.getByText("Przerwane kursy")).toBeVisible();
  // The inquiry step is a separate counter, not part of the cohort below it.
  await expect(page.getByText("osobny licznik")).toBeVisible();

  expectNoPageErrors(telemetry);
});
