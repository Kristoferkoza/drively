import { expect, type Page, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

const saveRecordNumber = async (page: Page, value?: string) => {
  const card = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Kategorie i numer ewidencyjny" });
  await card.getByRole("button", { name: "Edytuj" }).click();
  const dialog = page.getByRole("dialog");
  const field = dialog.getByLabel("Numer ewidencyjny instruktora");
  const before = await field.inputValue();
  if (value !== undefined) await field.fill(value);
  await dialog.getByRole("button", { name: "Zapisz" }).click();
  return { before, dialog };
};

// Two admins on one card: the second save, made from what the card showed
// before the first, is refused instead of silently undoing it.
test("a staff card opened before a colleague's save refuses to overwrite it", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/pracownicy");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/pracownicy/**");

  const stale = await page.context().newPage();
  await stale.goto(page.url());

  const first = await saveRecordNumber(page, "E2E/STALE/1");
  await expect(
    page.getByText("Kategorie i numer ewidencyjny zostały zapisane."),
  ).toBeVisible();
  await expect(first.dialog).toBeHidden();

  const refused = await saveRecordNumber(stale);
  await expect(
    stale.getByText("Ten wpis zmienił się, zanim zapisałeś swoje zmiany."),
  ).toBeVisible();
  await expect(refused.dialog).toBeVisible();

  // The first card's own save refreshed its read without a reload, so restoring
  // the demo value is accepted rather than refused.
  const restored = await saveRecordNumber(page, first.before);
  await expect(restored.dialog).toBeHidden();
  await expect(
    page.getByText("Ten wpis zmienił się, zanim zapisałeś swoje zmiany."),
  ).toHaveCount(0);

  expectNoPageErrors(telemetry);
});
