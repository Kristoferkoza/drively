import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

test.use({ viewport: { width: 1440, height: 900 } });

test("the new offer dialog fits the screen without scrolling", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/finanse/cennik`);

  await page.getByRole("button", { name: "Nowa oferta" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Nazwa oferty")).toBeVisible();

  const { scrollHeight, clientHeight } = await dialog.evaluate((element) => ({
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }));
  expect(scrollHeight).toBeLessThanOrEqual(clientHeight);
  // Variants, verification and sales flags are the offer page's, not the dialog's.
  await expect(dialog.getByText("Warianty kursu")).toHaveCount(0);
  await expect(dialog.getByText("Skąd pochodzi cena")).toHaveCount(0);
});

test("each part of an offer saves on its own page", async ({ page }) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/finanse/cennik`);

  await page.getByRole("table").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/finanse\/cennik\/[0-9a-f-]{36}$/);

  for (const [button, message] of [
    ["Zapisz ustawienia", "Zapisano ustawienia sprzedaży."],
    ["Zapisz weryfikację", "Zapisano weryfikację ceny."],
  ]) {
    await page.getByRole("button", { name: button }).click();
    await expect(page.getByText(message)).toBeVisible();
  }

  // AUDPO-66: a variant is a collapsed row with its own save.
  const variants = page.locator('[data-slot="accordion-item"]');
  const before = await variants.count();
  expect(before).toBeGreaterThan(0);
  await variants.first().locator("button").first().click();
  await page.getByRole("button", { name: "Zapisz wariant" }).first().click();
  await expect(page.getByText("Zapisano wariant kursu.")).toBeVisible();
  await expect(variants).toHaveCount(before);
});

test("the price list row opens the offer's variants and settings", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/finanse/cennik`);

  await page
    .getByRole("link", { name: "Warianty i ustawienia" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/finanse\/cennik\/[0-9a-f-]{36}$/);
  await expect(page.getByText("Warianty kursu")).toBeVisible();
});

// AUD-54: a new offer starts with no price and the chosen category's regulation hours.
test("a new offer asks for its price and suggests the category's hours", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/finanse/cennik`);

  await page.getByRole("button", { name: "Nowa oferta" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Cena bazowa (zł)")).toHaveValue("");

  await dialog.getByLabel("Kategoria").click();
  await page.getByRole("option", { name: /^D · / }).click();
  await expect(dialog.getByLabel("Teoria")).toHaveValue("20");
  await expect(dialog.getByLabel("Praktyka")).toHaveValue("60");

  await dialog.getByLabel("Nazwa oferty").fill("Kurs kat. D bez ceny");
  await dialog.getByRole("button", { name: "Dodaj ofertę" }).click();
  await expect(dialog.getByText("Podaj cenę większą od 0 zł.")).toBeVisible();
  await expect(dialog).toBeVisible();
});
