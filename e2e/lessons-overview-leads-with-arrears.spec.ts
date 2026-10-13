import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The counters on the lessons overview wore the same card frame as the cards that
 * open a list, so the owner clicked a number and nothing happened, and 333 overdue
 * entries stood fifth, after the archive.
 */
for (const width of [1440, 390]) {
  test(`at ${width}px the lessons overview leads with what waits for action`, async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);
    await signInAs(page, "owner");
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/szkoly/warszawa-autowera/lekcje");

    const cardTitles = page
      .locator('[data-slot="card"]')
      .filter({ has: page.getByRole("link", { name: "Otwórz" }) })
      .locator('[data-slot="card-title"]');
    await expect(cardTitles.first()).toHaveText("Jazdy do potwierdzenia");
    await expect(cardTitles.nth(1)).toHaveText("Dokumentacja do uzupełnienia");
    await expect(cardTitles.last()).toHaveText("Historia jazd");

    // The counters are flat tiles, not cards: none of them is a card frame.
    const counter = page.getByText("Do potwierdzenia", { exact: true }).first();
    await expect(counter).toBeVisible();
    await expect(
      page.locator('[data-slot="card"]').filter({ has: counter }),
    ).toHaveCount(0);

    expectNoPageErrors(telemetry);
  });
}
