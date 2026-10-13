import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// AUDPO-12. The card counted today and tomorrow and opened one instructor's
// calendar; it now counts today and opens today's list. The upcoming and history
// lists gained an instructor filter. Saves nothing.
test("the today card opens today's list", async ({ page }) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/lekcje`);

  const card = page
    .locator('[data-slot="card"]')
    .filter({ has: page.getByText("Dzisiejsze jazdy", { exact: true }) });
  await expect(card).toContainText(/\d+ lekcj\S* dzisiaj/);
  await expect(card).not.toContainText("jutro");
  await card.getByRole("link").click();

  await expect(page).toHaveURL(/\/lekcje\/nadchodzace\?termin=today$/);
  await expect(
    page.getByRole("combobox", { name: "Termin", exact: true }),
  ).toContainText("Dzisiaj");
});

for (const tab of ["nadchodzace", "przeszle"]) {
  test(`the ${tab} list narrows to one instructor`, async ({ page }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");
    await page.goto(`/szkoly/${slug}/lekcje/${tab}`);

    await page
      .getByRole("combobox", { name: "Instruktor", exact: true })
      .click();
    const first = page
      .getByRole("option")
      .filter({ hasNotText: "Wszyscy instruktorzy" })
      .first();
    const name = (await first.innerText()).trim();
    await first.click();

    await expect(page).toHaveURL(/[?&]instruktor=[0-9a-f-]{36}/);
    await expect(
      page.getByRole("combobox", { name: "Instruktor", exact: true }),
    ).toContainText(name);
  });
}

test("a teach-only instructor gets no instructor filter", async ({ page }) => {
  await signInAs(page, "instructor");
  const slug = await firstSchoolSlug(page, "instructor");
  await page.goto(`/szkoly/${slug}/lekcje/nadchodzace`);

  await expect(
    page.getByRole("combobox", { name: "Kategoria", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Instruktor", exact: true }),
  ).toHaveCount(0);
});
