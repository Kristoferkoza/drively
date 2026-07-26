import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-OPS-04: work the inbox cannot derive, because it exists only because
// somebody said so.
test("the office task board accepts a task and lists it", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/operacje/zadania");

  await expect(
    page.getByRole("heading", { name: "Zadania biura" }),
  ).toBeVisible();
  await expect(page.getByLabel("Co trzeba zrobić")).toBeVisible();

  const title = `Zadanie e2e ${Date.now()}`;
  await page.getByLabel("Co trzeba zrobić").fill(title);
  await page.getByRole("button", { name: "Dodaj zadanie" }).click();

  // Server Actions do not answer the client in this serving mode, so the effect
  // is verified after a reload rather than through a toast.
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(page.getByText(title)).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
