import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-KUR-03: the manager can close a course from the student's formalities tab,
// and the confirmation names the consequence instead of asking "are you sure".
test("the closure card offers both reasons and warns before closing", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/kursanci");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/formalnosci`);

  await expect(page.getByText("Zakończenie kursu")).toBeVisible();
  await expect(page.getByRole("radio", { name: /ukończone/i })).toBeVisible();
  await expect(page.getByRole("radio", { name: /przerwane/i })).toBeVisible();

  await page.getByRole("button", { name: "Zamknij kurs", exact: true }).first().click();
  await expect(page.getByText("Zamknąć kurs bez możliwości cofnięcia?")).toBeVisible();
  await page.getByRole("button", { name: "Anuluj" }).click();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
