import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The "Akcje" menu of a lesson stayed open under the dialog it opened, every
 * action was a filled button, and a past lesson still waiting for an outcome
 * looked like any other. Opened and cancelled here, so the demo data stays.
 */
for (const width of [1440, 390]) {
  test(`at ${width}px a lesson awaiting settlement leads with the complete action and its menu gives way to the dialog`, async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);
    await signInAs(page, "owner");
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/szkoly/warszawa-autowera/lekcje/rozliczenia");

    const row = page
      .locator("div.bg-muted")
      .filter({ hasText: "Do potwierdzenia" })
      .filter({ has: page.getByRole("button", { name: "Akcje lekcji" }) })
      .first();
    await expect(row).toBeVisible();

    const actions = row.getByRole("button", { name: "Akcje lekcji" });
    await actions.click();
    const menu = page.locator("[data-radix-popper-content-wrapper]");
    const menuButtons = menu.getByRole("button");
    await expect(menuButtons.first()).toHaveText("Zakończ");

    await menu.getByRole("button", { name: "Odwołaj" }).click();
    const dialog = page.getByRole("dialog", { name: "Odwołaj jazdę" });
    await expect(dialog).toBeVisible();
    await expect(menu).toHaveCount(0);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(actions).toBeFocused();

    expectNoPageErrors(telemetry);
  });
}
