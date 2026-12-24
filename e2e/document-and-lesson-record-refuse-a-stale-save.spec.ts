import { expect, type Page, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

const STALE = "Ten wpis zmienił się, zanim zapisałeś swoje zmiany.";

// Both tabs save what they loaded unchanged, so the demo data stays as it was;
// the first save alone moves the record past the second tab's read.
const openSecondTab = async (page: Page) => {
  const stale = await page.context().newPage();
  await stale.goto(page.url());
  return stale;
};

const editFirstLessonRecord = async (page: Page) => {
  await page
    .getByRole("button", { name: "Dokumentacja" })
    .filter({ visible: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: "Dokumentacja jazdy" });
  await dialog.getByRole("button", { name: "Edytuj" }).click();
  return dialog;
};

test("a lesson record opened before a colleague's save refuses to overwrite it", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "instructor");
  await page.goto("/szkoly/warszawa-autowera/lekcje/do-uzupelnienia");
  const stale = await openSecondTab(page);

  const first = await editFirstLessonRecord(page);
  const refused = await editFirstLessonRecord(stale);

  await first.getByRole("button", { name: "Zapisz dokumentację" }).click();
  await expect(
    first.getByText("Dokumentacja jazdy została zapisana."),
  ).toBeVisible();

  await refused.getByRole("button", { name: "Zapisz dokumentację" }).click();
  await expect(refused.getByText(STALE)).toBeVisible();
  await expect(
    refused.getByRole("button", { name: "Zapisz dokumentację" }),
  ).toBeVisible();

  // The first tab took the saved record as its new read, so it saves again.
  await first.getByRole("button", { name: "Edytuj" }).click();
  await first.getByRole("button", { name: "Zapisz dokumentację" }).click();
  await expect(
    first.getByText("Dokumentacja jazdy została zapisana."),
  ).toBeVisible();
  await expect(first.getByText(STALE)).toHaveCount(0);

  expectNoPageErrors(telemetry);
});

test("a document opened before a colleague's review refuses to overwrite it", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/kursanci/dokumenty");
  const stale = await openSecondTab(page);

  const openFirstDocument = async (tab: Page) => {
    await tab
      .getByRole("button", { name: "Zmień status" })
      .filter({ visible: true })
      .first()
      .click();
    return tab.getByRole("dialog");
  };
  const first = await openFirstDocument(page);
  const refused = await openFirstDocument(stale);

  await first.getByRole("button", { name: "Zapisz" }).click();
  await expect(
    page.getByText("Status dokumentu został zaktualizowany."),
  ).toBeVisible();

  await refused.getByRole("button", { name: "Zapisz" }).click();
  await expect(stale.getByText(STALE)).toBeVisible();
  await expect(refused).toBeVisible();

  expectNoPageErrors(telemetry);
});
