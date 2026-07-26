import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-KAD-01: an instructor's certificate deadlines are visible on their card,
// and a school that tracks none of them sees that stated rather than implied.
test("the staff card shows certificate validity", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/pracownicy");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/pracownicy/**");

  // CardTitle renders a div across the panel, so the card is matched by text.
  await expect(page.getByText("Uprawnienia i ważności")).toBeVisible();
  await expect(page.getByText("Badania lekarskie")).toBeVisible();
  await expect(page.getByText("Legitymacja instruktora")).toBeVisible();

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
