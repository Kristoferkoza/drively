import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// A new school could plan no lesson: an instructor's categories and record number
// were writable only from the command line. The office now keeps them on the card.
test("the office records an instructor's categories and record number on their card", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/pracownicy");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/pracownicy/**");

  const card = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Kategorie i numer ewidencyjny" });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Edytuj" }).click();

  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByLabel("Numer ewidencyjny instruktora"),
  ).toBeVisible();
  // Saved unchanged, so the demo data other specs read stays as it was.
  await dialog.getByRole("button", { name: "Zapisz" }).click();

  await expect(
    page.getByText("Kategorie i numer ewidencyjny zostały zapisane."),
  ).toBeVisible();
  await expect(dialog).toBeHidden();

  expectNoPageErrors(telemetry);
});
