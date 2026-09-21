import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";

// The learner enters the WORD theory result; the practical one is the school's.
test("the learner records a WORD theory result and leaves the practical to the school", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.goto("/moje-kursy");
  const courseHref = await page
    .locator('a[href^="/moje-kursy/"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href") ?? "")
        .find((href) => /^\/moje-kursy\/[0-9a-f-]{36}$/.test(href)),
    );
  expect(courseHref, "an active demo course").toBeTruthy();
  await page.goto(`${courseHref}/egzaminy`);

  // A WORD theory term without a date is one the learner can answer at once.
  await page.getByRole("button", { name: "Zapisz termin WORD" }).click();
  await expect(
    page.getByText("Termin egzaminu WORD został zapisany."),
  ).toBeVisible();

  const result = page
    .getByRole("form", { name: "Wynik egzaminu teoretycznego WORD" })
    .last();
  await result.getByRole("button", { name: "Niezdany" }).click();
  await expect(
    page.getByText("Zapisano: egzamin teoretyczny niezdany."),
  ).toBeVisible();
  // Entered, the result is offered for correction rather than asked again.
  await expect(
    page
      .getByRole("form", { name: "Wynik egzaminu teoretycznego WORD" })
      .last()
      .getByRole("button", { name: "Zmień na zdany" }),
  ).toBeVisible();

  // A practical term shows who enters its result instead of a field.
  await page.getByRole("combobox", { name: "Typ egzaminu WORD" }).click();
  await page.getByRole("option", { name: "Praktyczny" }).click();
  await page.getByRole("button", { name: "Zapisz termin WORD" }).click();
  await expect(
    page.getByText("Wynik egzaminu praktycznego wpisuje szkoła").first(),
  ).toBeVisible();
});
