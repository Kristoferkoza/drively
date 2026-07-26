import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-AN-05: the analytics page used to say "reports are coming". It now answers
// four questions, with the numbers readable as text next to every chart.
test("the analytics page shows real numbers, not a placeholder", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/analityka");

  await expect(page.getByText("Raporty są w przygotowaniu")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Nowe zapisy w miesiącach" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Zrealizowane jazdy w miesiącach" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Gdzie stoją kursanci" }),
  ).toBeVisible();
  await expect(page.getByText("Aktywni kursanci")).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
