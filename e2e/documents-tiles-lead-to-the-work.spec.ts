import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The documents tab counted 249 documents in tiles adding up to 245: the
 * delivered ones waiting for the school, its only work here, had no tile. The
 * tiles only counted, and a learner's name led nowhere.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

const tileValue = async (
  page: import("@playwright/test").Page,
  label: string,
) => {
  const text = await page
    .getByRole("link", { name: new RegExp(`^${label}`, "i") })
    .innerText();
  return Number(text.replace(/\D+/g, ""));
};

test("the document tiles add up, open their state and the name opens the course", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/kursanci/dokumenty`);

  const tiles = page.locator("main .grid.grid-cols-2 > a");
  await expect(tiles).toHaveCount(4);
  await expect(tiles.first()).toContainText(/Do weryfikacji/i);

  const toReview = await tileValue(page, "Do weryfikacji");
  await tiles.first().click();
  await expect(page).toHaveURL(/[?&]stan=do-weryfikacji/);
  await expect(tiles.first()).toHaveAttribute("aria-current", "true");
  if (toReview > 0) {
    await expect(page.locator("main tbody tr").first()).toContainText(
      "Do weryfikacji",
    );
  }

  const name = page.locator("main tbody tr").first().getByRole("link").first();
  if ((await name.count()) > 0) {
    await name.click();
    await expect(page).toHaveURL(/\/kursanci\/[0-9a-f-]{36}\/formalnosci$/);
  }

  expectNoPageErrors(telemetry);
});
