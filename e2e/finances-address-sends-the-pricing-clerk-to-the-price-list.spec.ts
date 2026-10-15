import { expect, test } from "@playwright/test";

import {
  demoPricingClerk,
  expectNoPageErrors,
  signInWithCredentials,
  trackPageTelemetry,
} from "./helpers";

// The navigation already sends a clerk who only prices courses to the price
// list; the typed address of the finances overview lands there too.
test("the finances address sends a pricing-only clerk to the price list", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInWithCredentials(page, demoPricingClerk);
  await page.goto("/szkoly/warszawa-autowera/finanse");

  await page.waitForURL("**/szkoly/warszawa-autowera/finanse/cennik");
  await expect(page.getByRole("table")).toBeVisible();
  await expect(page.getByText("Finanse są poza Twoim zakresem")).toHaveCount(0);

  expectNoPageErrors(telemetry);
});
