import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// The leave dialog took its lesson actions from a page of prefetched lessons:
// eight on the staff card, so a manager got "Otwórz lekcje" instead of
// "Zmień termin" and "Odwołaj". Never confirms the leave, so the seed stays.
test.use({ viewport: { width: 1440, height: 900 } });

const isoDay = (offset: number) => {
  const day = new Date();
  day.setDate(day.getDate() + offset);
  const month = String(day.getMonth() + 1).padStart(2, "0");
  return `${day.getFullYear()}-${month}-${String(day.getDate()).padStart(2, "0")}`;
};

test("the leave conflict dialog offers moving and cancelling every lesson of the range", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/pracownicy?szukaj=Adam%20Instruktor`);
  await page
    .getByRole("link", { name: "Szczegóły" })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL(/\/pracownicy\/[0-9a-f-]{36}/);

  await page.locator("#vacation-date-range").click();
  await page.locator(`button[data-day="${isoDay(1)}"]`).click();
  const end = page.locator(`button[data-day="${isoDay(2)}"]`);
  if ((await end.count()) === 0) {
    await page.getByRole("button", { name: /następny miesiąc/i }).click();
  }
  await end.click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Dodaj urlop" }).click();

  const dialog = page.getByRole("alertdialog");
  const reschedule = dialog.getByRole("button", { name: "Zmień termin" });
  await expect(reschedule.first()).toBeVisible();
  const lessons = await reschedule.count();
  expect(
    lessons,
    "the seed gives the demo instructor lessons this week",
  ).toBeGreaterThan(0);
  await expect(dialog.getByRole("button", { name: "Odwołaj" })).toHaveCount(
    lessons,
  );
  await expect(dialog.getByRole("link", { name: "Otwórz lekcje" })).toHaveCount(
    0,
  );
});
