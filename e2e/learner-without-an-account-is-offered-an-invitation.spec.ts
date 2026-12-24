import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { PANEL_MUTATION_TIMEOUT, firstSchoolSlug } from "./helpers";

const NO_ACCOUNT = "Kursant nie ma jeszcze aktywnego konta";
const INVITE = "Wyślij zaproszenie do konta";

// A learner the school entered reads neither the chat nor a proposed date until
// they set a password, so both places say so and offer the invitation.
test("chat and a date proposal warn about a learner without an account and offer the invitation", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  const email = `bez.konta.${Date.now()}@example.com`;
  await page.goto(`/szkoly/${slug}/kursanci`);
  await page.getByRole("button", { name: "Zapisz kursanta" }).click();
  const enrollDialog = page.getByRole("dialog", {
    name: "Zapisz kursanta na kurs",
  });
  await enrollDialog.getByLabel("Adres e-mail kursanta").fill(email);
  await enrollDialog.getByLabel("Imię").fill("Zenon");
  // Sorts last, so a spec that opens the first learner on the list never lands here.
  await enrollDialog.getByLabel("Nazwisko").fill("Zwolak");
  await enrollDialog.getByLabel("Uzgodniona cena (zł)").fill("3000");
  await enrollDialog.getByLabel("Kurs z cennika").click();
  // Category B, which the demo school has instructors and cars for, so a lesson can be planned.
  await page.getByRole("option", { name: /\bB\b/ }).first().click();
  await enrollDialog.getByRole("button", { name: "Zapisz kursanta" }).click();
  await expect(enrollDialog).toBeHidden({ timeout: PANEL_MUTATION_TIMEOUT });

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
  const courseUuid = card!.split("/").pop();

  await page.goto(`/szkoly/${slug}/wiadomosci/${courseUuid}`);
  await expect(page.getByText(NO_ACCOUNT)).toBeVisible();
  await expect(page.getByRole("button", { name: INVITE })).toBeVisible();

  await page.goto(`${card}/lekcje?planuj=1`);
  const lessonDialog = page.getByRole("dialog", { name: "Zaplanuj jazdę" });
  await expect(lessonDialog).toBeVisible();
  await expect(lessonDialog.getByText(NO_ACCOUNT)).toHaveCount(0);
  await lessonDialog
    .getByRole("checkbox", { name: "Wyślij jako propozycję terminu" })
    .click();
  await expect(lessonDialog.getByText(NO_ACCOUNT)).toBeVisible();

  // The invitation sits inside the lesson form, so sending it must not submit the lesson.
  await lessonDialog.getByRole("button", { name: INVITE }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Wyślij zaproszenie", exact: true })
    .click();
  await expect(page.getByText("Zaproszenie zostało wysłane.")).toBeVisible({
    timeout: PANEL_MUTATION_TIMEOUT,
  });
  await expect(lessonDialog).toBeVisible();
});
