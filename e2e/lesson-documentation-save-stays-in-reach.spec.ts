import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The documentation dialog scrolled as a whole, so on a phone "Anuluj" and
 * "Zapisz dokumentację" sat below nine fields. Only the body scrolls now; the
 * dialog is opened for editing and left untouched, so nothing is saved.
 */
test("at 390 px the documentation dialog keeps its title and save buttons in view while its fields scroll", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "instructor");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/szkoly/warszawa-autowera/lekcje/do-uzupelnienia");

  await page
    .getByRole("button", { name: "Dokumentacja" })
    .filter({ visible: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: "Dokumentacja lekcji" });
  await dialog.getByRole("button", { name: "Edytuj" }).click();

  const title = dialog.getByRole("heading", { name: "Dokumentacja lekcji" });
  const cancel = dialog.getByRole("button", { name: "Anuluj" });
  const save = dialog.getByRole("button", { name: "Zapisz dokumentację" });
  await expect(cancel).toBeInViewport();
  await expect(save).toBeInViewport();

  const lastField = dialog.getByLabel("Plan kolejnej lekcji");
  await lastField.scrollIntoViewIfNeeded();
  await expect(lastField).toBeInViewport();
  await expect(title).toBeInViewport();
  await expect(cancel).toBeInViewport();
  await expect(save).toBeInViewport();

  // The fields moved under the title, the dialog itself did not.
  const scrolled = await dialog.evaluate((element) => ({
    dialog: element.scrollTop,
    body: element.querySelector('[aria-live="polite"]')?.scrollTop ?? 0,
  }));
  expect(scrolled.dialog).toBe(0);
  expect(scrolled.body).toBeGreaterThan(0);

  expectNoPageErrors(telemetry);
});
