import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { PANEL_MUTATION_TIMEOUT } from "./helpers";

const pad = (value: number) => String(value).padStart(2, "0");

// A term is required and its result is entered once it has passed, so the term
// is yesterday at this minute (plus an offset); a rerun within that minute is
// refused, since the backend allows one term per enrollment at a given time.
async function addPastWordTerm(page: Page, minuteOffset: number) {
  const now = new Date();
  const when = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  when.setMinutes(when.getMinutes() + minuteOffset);

  await page.getByRole("button", { name: "Data egzaminu WORD" }).click();
  if (when.getMonth() !== now.getMonth()) {
    await page.locator(".rdp-button_previous").click();
  }
  await page
    .locator(
      `button[data-day="${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}"]`,
    )
    .click();
  await page
    .getByRole("combobox", { name: "Godzina egzaminu WORD" })
    .fill(`${pad(when.getHours())}:${pad(when.getMinutes())}`);
  await page.getByRole("button", { name: "Zapisz termin WORD" }).click();
}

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

  await addPastWordTerm(page, 0);
  await expect(
    page.getByText("Termin egzaminu WORD został zapisany."),
  ).toBeVisible({ timeout: PANEL_MUTATION_TIMEOUT });

  const result = page
    .getByRole("form", { name: "Wynik egzaminu teoretycznego WORD" })
    .last();
  await result.getByRole("button", { name: "Niezdany" }).click();
  await expect(
    page.getByText("Zapisano: egzamin teoretyczny niezdany."),
  ).toBeVisible({ timeout: PANEL_MUTATION_TIMEOUT });
  // Entered, the result is offered for correction rather than asked again.
  await expect(
    page
      .getByRole("form", { name: "Wynik egzaminu teoretycznego WORD" })
      .last()
      .getByRole("button", { name: "Zmień na zdany" }),
  ).toBeVisible({ timeout: PANEL_MUTATION_TIMEOUT });

  // A practical term shows who enters its result instead of a field.
  await page.getByRole("combobox", { name: "Typ egzaminu WORD" }).click();
  await page.getByRole("option", { name: "Praktyczny" }).click();
  await addPastWordTerm(page, 1);
  await expect(
    page.getByText("Wynik egzaminu praktycznego wpisuje szkoła").first(),
  ).toBeVisible({ timeout: PANEL_MUTATION_TIMEOUT });
});
