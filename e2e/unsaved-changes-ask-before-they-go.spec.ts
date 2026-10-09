import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * Escape in the documentation dialog threw away what the instructor had typed,
 * and a tab change silently undid a schedule preset. Both now ask first; nothing
 * is saved here, so the demo data stays as it was.
 */
const SCHOOL = "/szkoly/warszawa-autowera";
const DISCARD = "Odrzucić niezapisane zmiany?";

test("escape with typed text keeps the documentation dialog open until the loss is confirmed", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/lekcje/do-uzupelnienia?stan=instructor_overdue`);

  await page
    .getByRole("table")
    .getByRole("button", { name: "Dokumentacja" })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: "Dokumentacja lekcji" });
  await dialog.getByRole("button", { name: "Edytuj" }).click();
  const mistakes = dialog.getByLabel("Błędy do poprawy");
  await mistakes.fill("Zbyt późne hamowanie przed przejściem");

  await page.keyboard.press("Escape");
  const question = page.getByRole("alertdialog", { name: DISCARD });
  await expect(question).toBeVisible();
  await question.getByRole("button", { name: "Wróć do edycji" }).click();
  await expect(dialog).toBeVisible();
  await expect(mistakes).toHaveValue("Zbyt późne hamowanie przed przejściem");
  await expect(question).toBeHidden();

  await page.keyboard.press("Escape");
  await question.getByRole("button", { name: "Odrzuć zmiany" }).click();
  await expect(dialog).toBeHidden();

  expectNoPageErrors(telemetry);
});

test("a tab change with an unsaved schedule asks before it leaves", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  const schedule = `${SCHOOL}/szkola/moj-grafik`;
  await page.goto(schedule);

  await page.getByRole("button", { name: "Cały tydzień 8:00–20:00" }).click();
  const preferences = page.getByRole("link", { name: "Preferencje" });
  await preferences.click();

  const question = page.getByRole("alertdialog", { name: DISCARD });
  await expect(question).toBeVisible();
  await question.getByRole("button", { name: "Wróć do edycji" }).click();
  await expect(page).toHaveURL(schedule);

  await preferences.click();
  await question.getByRole("button", { name: "Odrzuć zmiany" }).click();
  await expect(page).toHaveURL(`${SCHOOL}/szkola/preferencje`);

  expectNoPageErrors(telemetry);
});
