import { expect, test } from "@playwright/test";

import { demoOwner, demoStudent, trackPageTelemetry } from "./helpers";

// L26-AN-04: the school's own funnel. Walking the search and the profile first
// is the point - the report has to be fed by the same steps a learner takes,
// not by a fixture.
test("browsing the search feeds the school's own funnel report", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoStudent.email);
  await page.locator("input[type=password]").fill(demoStudent.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/wyszukiwarka/szkoly?kategoria=B");
  await expect(page.getByRole("link", { name: /AUTOWERA/ }).first()).toBeVisible();
  // The impressions request is fire-and-forget, so give it a moment to land.
  await page.waitForTimeout(1500);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/analityka");

  await expect(
    page.getByRole("heading", { name: "Skąd biorą się kursanci" }),
  ).toBeVisible();
  await expect(page.getByText("Pokazana w wynikach")).toBeVisible();
  await expect(page.getByText("Opłacony zapis")).toBeVisible();
  // The ruling: no market comparison anywhere on this surface.
  await expect(page.getByText(/średnia|benchmark|konkurenc/i)).toHaveCount(0);

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});
