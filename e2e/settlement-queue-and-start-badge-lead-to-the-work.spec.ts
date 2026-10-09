import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * Operations told the owner "Brak zaległych jazd" while the lessons list held
 * lessons to settle, because the card counted only the reader's own; and the
 * start page counted documentation entries as "lekcje" behind a plain badge.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

test("operations shows the owner the school's lessons to settle", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/lekcje/rozliczenia`);
  await expect(page.getByRole("button", { name: "Akcje lekcji" }).first()).toBeVisible();

  await page.goto(`${SCHOOL}/operacje/rozliczenia`);
  await expect(page.getByText("Brak zaległych jazd")).toHaveCount(0);

  expectNoPageErrors(telemetry);
});

test("the start page badge counts documentation entries and opens their list", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/strona-glowna");

  const badge = page.getByRole("link", { name: /Do domknięcia: \d+ wpis/ }).first();
  await expect(badge).toContainText("dokumentacji");
  await badge.click();
  await expect(page).toHaveURL(/\/lekcje\/do-uzupelnienia$/);

  expectNoPageErrors(telemetry);
});
