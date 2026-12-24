import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { PANEL_MUTATION_TIMEOUT, firstSchoolSlug } from "./helpers";

// A surname with no space in it has no word to break at, and the card header
// used to push it past the right edge of the screen.
const LONG_SURNAME = "Wielkopolskakowalska".repeat(8).slice(0, 145);

test("a long surname wraps inside the learner card header", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  // A fresh address every run, so the card opened below is the one created here.
  const email = `dlugie.nazwisko.${Date.now()}@example.com`;

  await page.goto(`/szkoly/${slug}/kursanci`);
  await page.getByRole("button", { name: "Zapisz kursanta" }).click();
  const dialog = page.getByRole("dialog", { name: "Zapisz kursanta na kurs" });
  await dialog.getByLabel("Adres e-mail kursanta").fill(email);
  await dialog.getByLabel("Imię").fill("Ola");
  await dialog.getByLabel("Nazwisko").fill(LONG_SURNAME);
  await dialog.getByLabel("Kurs z cennika").click();
  await page.getByRole("option").first().click();
  await dialog.getByRole("button", { name: "Zapisz kursanta" }).click();
  await expect(dialog).toBeHidden({ timeout: PANEL_MUTATION_TIMEOUT });

  await page.goto(
    `/szkoly/${slug}/kursanci?szukaj=${encodeURIComponent(email)}`,
  );
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const heading = page.getByRole("heading", { level: 1, name: /^Ola / });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(heading).toContainText(LONG_SURNAME);
    const fits = await heading.evaluate(
      (element) =>
        element.scrollWidth <= element.clientWidth &&
        element.getBoundingClientRect().right <= window.innerWidth,
    );
    expect(fits, `the header fits the screen at ${width} px`).toBe(true);
  }
});
