import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-KOM-02: e-mail has a delivery path; SMS and push do not. A switch that
// promises a channel nobody drains is worse than no switch.
test("the preferences screen only offers channels the product delivers on", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/profil/preferencje");

  await expect(page.getByText("E-mail").first()).toBeVisible();
  await expect(page.getByText("Powiadomienia push")).toHaveCount(0);
  await expect(page.getByText("Ważne powiadomienia przez SMS")).toHaveCount(0);

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
