import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

const NOTE = "Notatka wewnętrzna";
const SAVED = "Checklista została zapisana.";

const saveNote = async (page: Page, note: string) => {
  await page.getByLabel(NOTE).fill(note);
  await page.getByRole("button", { name: "Zapisz checklistę" }).click();
};

// The note is the field no other spec reads, and the test puts it back.
test("a second tab saving the checklist from the same read is told to reopen the form", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/kursanci");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/formalnosci`);
  const original = await page.getByLabel(NOTE).inputValue();

  const second = await page.context().newPage();
  const secondTelemetry = trackPageTelemetry(second);
  await second.goto(`${coursePath}/formalnosci`);
  await expect(second.getByLabel(NOTE)).toHaveValue(original);

  const firstNote = `Zapis z pierwszej karty ${Date.now()}`;
  await saveNote(page, firstNote);
  await expect(page.getByText(SAVED)).toBeVisible();

  await saveNote(second, "Zapis z drugiej karty");
  await expect(second.getByText(/Otwórz formularz ponownie/)).toBeVisible();
  await expect(second.getByLabel(NOTE)).toHaveValue(firstNote);

  // The first tab's own save moved its read, so saving again needs no reload.
  await expect(page.getByText(SAVED)).toHaveCount(0, { timeout: 10_000 });
  await saveNote(page, original);
  await expect(page.getByText(SAVED)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(NOTE)).toHaveValue(original);

  expectNoPageErrors(telemetry);
  expectNoPageErrors(secondTelemetry);
});
