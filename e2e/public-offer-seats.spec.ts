import { expect, test } from "@playwright/test";

import { trackPageTelemetry } from "./helpers";

// L26-MKT-04: an offer that states a capacity counts its seats down, and one
// that states nothing says nothing. Both are on the same demo profile, because
// the mistake worth catching is the second reading like the first.
test("the school profile counts seats down only where a capacity was stated", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/szkoly-jazdy/warszawa/warszawa-autowera");

  await expect(page.getByRole("heading", { name: "Kursy i cennik" })).toBeVisible();
  await expect(page.getByText("Zostało 8 miejsc")).toBeVisible();
  await expect(page.getByText("Zostało ostatnie miejsce")).toBeVisible();

  // The B course states no capacity in the demo, so its row carries no seat
  // sentence at all - not a dash, not "bez limitu".
  const seatSentences = await page.getByText(/miejsc/).count();
  expect(seatSentences).toBe(2);

  // The same sentence follows the learner onto the offer page, where the
  // decision is actually made.
  await page.getByRole("link", { name: "Szczegóły" }).last().click();
  await page.waitForURL("**/kursy/**");
  await expect(page.getByText("Zostało ostatnie miejsce")).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});
