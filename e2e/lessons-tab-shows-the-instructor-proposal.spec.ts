import { expect, test } from "@playwright/test";

import {
  demoPaperwork,
  expectNoPageErrors,
  signInWithCredentials,
  trackPageTelemetry,
} from "./helpers";

/*
 * A learner whose current instructor had no free days scrolled an empty
 * calendar on "Jazdy", while the school waited for an answer shown only on the
 * overview. Nothing is answered here, so the proposal stays open.
 */
test("at 390 px the lessons tab leads with the open instructor proposal and says why the days are empty", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await signInWithCredentials(page, demoPaperwork);
  await page.goto("/moje-kursy");

  const courses = await page
    .locator('a[href^="/moje-kursy/"]')
    .evaluateAll((links) => [
      ...new Set(
        links
          .map((link) => link.getAttribute("href") ?? "")
          .filter((href) => /^\/moje-kursy\/[0-9a-f-]{36}$/.test(href)),
      ),
    ]);

  const card = page.locator("#propozycja-instruktora");
  let found = false;
  for (const course of courses) {
    await page.goto(`${course}/jazdy`);
    if (await card.isVisible()) {
      found = true;
      break;
    }
  }
  expect(
    found,
    "seed demo nie ma otwartej propozycji instruktora dla paperwork; uruchom seed_demo_data",
  ).toBe(true);

  await expect(
    card.getByRole("button", { name: "Akceptuję zmianę" }),
  ).toBeVisible();
  await expect(
    card.getByRole("button", { name: "Wolę poczekać" }),
  ).toBeVisible();
  await expect(card).toContainText("nie ma wolnych terminów");
  await expect(card).toContainText(
    "Kalendarz poniżej pokazuje wolne terminy obecnego instruktora",
  );

  // The decision comes before the days it explains.
  const calendarDay = page
    .getByRole("button", { name: /Następny dzień/ })
    .first();
  const cardBox = await card.boundingBox();
  const dayBox = await calendarDay.boundingBox();
  expect(cardBox && dayBox && cardBox.y < dayBox.y).toBe(true);

  expectNoPageErrors(telemetry);
});
