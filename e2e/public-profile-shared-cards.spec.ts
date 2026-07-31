import { expect, test } from "@playwright/test";

import { trackPageTelemetry } from "./helpers";

// L26-MKT-03: the public profile now renders the same contact card and the same
// review rows as the signed-in one. These are the three things the public copy
// was missing, so they are what proves the merge landed.
test("the public school profile uses the shared contact card and review rows", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/szkoly-jazdy/warszawa/warszawa-autowera");

  await expect(page.getByRole("heading", { name: "Kontakt" })).toBeVisible();
  // Click-to-call and mailto, which the public copy did not have.
  await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  await expect(page.locator('a[href^="mailto:"]').first()).toBeVisible();
  // The address line the public copy did have, kept by the merged card.
  await expect(page.getByText("Warszawa", { exact: false }).first()).toBeVisible();

  await expect(
    page.getByRole("heading", { name: "Opinie kursantów" }),
  ).toBeVisible();
  // The shared review row writes the category as "Kat. B - ...", where the
  // public copy wrote "kat. B".
  await expect(page.getByText(/^Kat\. /).first()).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});
