import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-FIN-03 + L26-FIN-04: hours per instructor on their own tab, so that
// "rozliczenie" stops meaning three different things at once.
test("the instructor payouts tab reports hours and amounts", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/finanse/instruktorzy");

  await expect(page.getByText("Rozliczenie instruktorów")).toBeVisible();
  // Its own tab, apart from the Drively payouts the pilot keeps behind the marketplace flag.
  await expect(
    page.getByRole("link", { name: "Wypłaty instruktorów" }),
  ).toBeVisible();
  // The owner sees money, so the money columns must be there.
  await expect(
    page.getByRole("columnheader", { name: "Do wypłaty" }),
  ).toBeVisible();

  expectNoPageErrors(telemetry);
});
