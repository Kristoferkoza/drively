import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// The demo school has a retired car whose inspection and insurance lapsed, so
// the service tab raised a red alarm for a car nobody drives. Saves nothing.
test.use({ viewport: { width: 390, height: 844 } });

const serviceCards = (page: Page) =>
  page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Terminy techniczne i serwis" })
    .locator("div.rounded-none.border");

test("a retired vehicle carries no deadline alarm and stands last", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/pojazdy/serwis`);

  const last = serviceCards(page).last();
  await expect(last).toContainText("Wycofany");
  await expect(last).not.toContainText("Po terminie");
  await expect(last).not.toContainText("Brak terminu");
});

test("the change deadline link opens the edit window of that vehicle", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/pojazdy/serwis`);

  await serviceCards(page)
    .first()
    .getByRole("link", { name: "Zmień termin" })
    .click();
  await page.waitForURL(/\/pojazdy\?pojazd=[0-9a-f-]{36}$/);
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a card title shows the whole registration number at 390 px", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/pojazdy/serwis`);

  const cut = await serviceCards(page).evaluateAll((cards) =>
    cards
      .map((card) => card.querySelector("div.font-bold") as HTMLElement)
      .filter((title) => title.scrollWidth > title.clientWidth)
      .map((title) => title.textContent),
  );
  expect(cut, "titles cut at 390 px").toEqual([]);
});
