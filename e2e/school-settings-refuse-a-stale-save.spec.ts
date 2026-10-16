import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

const STALE = "Ten wpis zmienił się, zanim zapisałeś swoje zmiany.";
const SAVED = "Ustawienia szkoły zostały zapisane.";

// Two admins on one settings page. Both save what they loaded unchanged, so the
// demo data stays as it was; the first save alone moves the school past the
// second tab's read.
test("a settings page opened before a colleague's save refuses to overwrite it", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/szkola/preferencje");
  const stale = await page.context().newPage();
  await stale.goto(page.url());

  const save = { name: "Zapisz preferencje" };
  await page.getByRole("button", save).click();
  await expect(page.getByText(SAVED)).toBeVisible();

  await stale.getByRole("button", save).click();
  await expect(stale.getByText(STALE)).toBeVisible();

  // The first tab's own save refreshed the page and its token, so it saves again.
  await page.getByRole("button", save).click();
  await expect(page.getByText(SAVED)).toHaveCount(2);
  await expect(page.getByText(STALE)).toHaveCount(0);

  expectNoPageErrors(telemetry);
});
