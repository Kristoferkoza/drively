import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-MKT-01: a learner asks one school a question without enrolling, and the
// front desk answers it from the panel.
test("an inquiry sent from a public profile lands in the school queue", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/szkoly-jazdy/warszawa/warszawa-autowera");

  await expect(page.getByRole("heading", { name: "Zapytaj o kurs" })).toBeVisible();

  const name = `Ola ${Date.now()}`;
  await page.getByLabel("Imię").fill(name);
  await page.getByLabel("Telefon").fill("+48 601 202 303");
  await page.getByLabel("Wiadomość").fill("Kiedy startuje kurs wieczorowy?");
  await page.getByRole("button", { name: "Wyślij zapytanie" }).click();

  // Server Actions do not answer the client in this serving mode, so the effect
  // is verified in the panel rather than through the confirmation card.
  await page.waitForTimeout(1500);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/operacje/zapytania");

  await expect(
    page.getByRole("heading", { name: "Zapytania kursantów" }),
  ).toBeVisible();
  await expect(page.getByText(name)).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});
