import { expect, test } from "@playwright/test";

import { demoStudent, trackPageTelemetry } from "./helpers";

// L26-MKT-05: the signed-in half of the funnel loses the school's phone number
// and e-mail exactly like the public profile does, and gains the inquiry form
// in their place. Without the form this route would be the one place a learner
// can read everything about a school and have no way to ask it anything.
test("the signed-in school profile publishes no direct channel and offers the inquiry form", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoStudent.email);
  await page.locator("input[type=password]").fill(demoStudent.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/wyszukiwarka/szkoly?kategoria=B");
  await page.getByRole("link", { name: /AUTOWERA/ }).first().click();
  await page.waitForURL(/\/wyszukiwarka\/szkoly\/[0-9a-f-]+/);

  await expect(page.getByRole("heading", { name: "Adres i godziny" })).toBeVisible();
  await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Zapytaj o kurs" })).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});
