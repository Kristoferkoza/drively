import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { PANEL_MUTATION_TIMEOUT, firstSchoolSlug } from "./helpers";

const GUARDIAN_CONSENT = "Zgoda rodzica lub opiekuna";

// DDMMYYYY of a birthday that turned the learner 17 this year, for the segmented date input.
const seventeenYearsAgo = () => {
  const today = new Date();
  const day = String(Math.min(today.getDate(), 28)).padStart(2, "0");
  const month = String(today.getMonth() + 1).padStart(2, "0");
  return `${day}${month}${today.getFullYear() - 17}`;
};

const enterLearner = async (page: Page, slug: string, birthDate?: string) => {
  const email = `niepelnoletni.${Date.now()}@example.com`;
  await page.goto(`/szkoly/${slug}/kursanci`);
  await page.getByRole("button", { name: "Zapisz kursanta" }).click();
  const dialog = page.getByRole("dialog", { name: "Zapisz kursanta na kurs" });
  await dialog.getByLabel("Adres e-mail kursanta").fill(email);
  await dialog.getByLabel("Imię").fill("Igor");
  // Sorts last, so a spec that opens the first learner on the list never lands here.
  await dialog.getByLabel("Nazwisko").fill("Zybert");
  await dialog.getByLabel("Uzgodniona cena (zł)").fill("3000");
  if (birthDate) {
    // A react-aria segmented input, typed rather than filled.
    await dialog
      .getByRole("group", { name: "Data urodzenia (opcjonalnie)" })
      .click();
    await page.keyboard.type(birthDate);
  }
  await dialog.getByLabel("Kurs z cennika").click();
  await page.getByRole("option", { name: /\bB\b/ }).first().click();
  await dialog.getByRole("button", { name: "Zapisz kursanta" }).click();
  await expect(dialog).toBeHidden({ timeout: PANEL_MUTATION_TIMEOUT });

  // One row means the search has landed: the address is unique to this run.
  await page.goto(
    `/szkoly/${slug}/kursanci?szukaj=${encodeURIComponent(email)}`,
  );
  const learnerCards = async () => [
    ...new Set(
      await page
        .locator('a[href*="/kursanci/"]')
        .evaluateAll((links) =>
          links
            .map((link) => link.getAttribute("href") ?? "")
            .filter((value) => /\/kursanci\/[0-9a-f-]{36}$/.test(value)),
        ),
    ),
  ];
  await expect
    .poll(async () => (await learnerCards()).length, { timeout: 15000 })
    .toBe(1);
  const [card] = await learnerCards();
  return card!;
};

test("a learner the office enters as a 17-year-old is asked for guardian consent", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  const card = await enterLearner(page, slug, seventeenYearsAgo());

  await page.goto(card);
  await expect(page.getByText("Data urodzenia:")).toBeVisible();
  await page.goto(`${card}/formalnosci`);
  await expect(page.getByText(GUARDIAN_CONSENT).first()).toBeVisible();
});

test("the card fills in a birth date the office did not have at enrolment", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  const card = await enterLearner(page, slug);

  await page.goto(card);
  await page.getByRole("button", { name: "Uzupełnij datę urodzenia" }).click();
  const dialog = page.getByRole("dialog", { name: "Uzupełnij datę urodzenia" });
  await dialog.getByRole("group", { name: "Data urodzenia" }).click();
  await page.keyboard.type(seventeenYearsAgo());
  await dialog.getByRole("button", { name: "Zapisz datę urodzenia" }).click();
  await expect(page.getByText("Data urodzenia została zapisana.")).toBeVisible({
    timeout: PANEL_MUTATION_TIMEOUT,
  });
  await expect(page.getByText("Data urodzenia:")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Uzupełnij datę urodzenia" }),
  ).toHaveCount(0);

  await page.goto(`${card}/formalnosci`);
  await expect(page.getByText(GUARDIAN_CONSENT).first()).toBeVisible();
});
