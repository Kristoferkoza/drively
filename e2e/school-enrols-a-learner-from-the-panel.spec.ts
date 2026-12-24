import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { PANEL_MUTATION_TIMEOUT, firstSchoolSlug } from "./helpers";

// PANEL-01. A school with payments switched off had no way at all to put a
// learner on a course: an enrolment could only come from a paid checkout or
// from a command-line import. This walks the path the row asks for, from the
// roster to an active enrolment, without touching Django admin.
test("the office enrols a learner from the roster page", async ({ page }) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/kursanci`);

  // A fresh address every run: the same one twice would reuse the account and
  // the second run would assert against an enrolment it did not create.
  const email = `kursantka.${Date.now()}@example.com`;

  await page.getByRole("button", { name: "Zapisz kursanta" }).click();
  // Named: the date field opens a popover, which is a dialog too.
  const dialog = page.getByRole("dialog", { name: "Zapisz kursanta na kurs" });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("Adres e-mail kursanta").fill(email);
  await dialog.getByLabel("Imię").fill("Lena");
  await dialog.getByLabel("Nazwisko").fill("Testowa");
  // The course comes from the school's own price list, which is where the
  // hours the regulation ties to a category are already stated, and its price
  // fills the field.
  const price = dialog.getByLabel("Uzgodniona cena (zł)");
  await dialog.getByLabel("Kurs z cennika").click();
  const firstOffer = page.getByRole("option").first();
  const firstOfferLabel = (await firstOffer.textContent()) ?? "";
  await firstOffer.click();
  await expect(price).not.toHaveValue("");
  expect(firstOfferLabel.replace(/\D/g, "")).toMatch(
    new RegExp(`${await price.inputValue()}$`),
  );

  // A price the office typed stays when the course changes.
  await price.fill("3800");
  await dialog.getByLabel("Kurs z cennika").click();
  await page.getByRole("option").nth(1).click();
  await expect(price).toHaveValue("3800");

  await dialog.getByRole("button", { name: "Zapisz kursanta" }).click();

  await expect(dialog).toBeHidden({ timeout: PANEL_MUTATION_TIMEOUT });

  // Searched rather than read off the first page: the demo school carries
  // close to a hundred learners and the list is sorted by name, so a new row
  // lands wherever the alphabet puts it. The roster is still the proof the row
  // asks for, the search is only how it is reached.
  await page.goto(
    `/szkoly/${slug}/kursanci?szukaj=${encodeURIComponent(email)}`,
  );
  // `.first()` because the roster draws each learner twice, once for the table
  // and once for the card layout a narrow screen gets; only one of them is on
  // screen at a time.
  await expect(page.getByText("Lena Testowa").first()).toBeVisible();
});
