import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The time field appended what was typed to the time it showed ("14:000915"),
 * then silently went back to it on leaving; and every focus opened the picker,
 * so a field focused by a failed validation covered its own message. Nothing is
 * saved here: the working hours form is never submitted.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

test("the time field takes 8.30 and 0915, names what it cannot read and opens on a click", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/szkola/godziny-pracy`);
  // Each day keeps its hours folded until opened.
  await page
    .getByRole("button", { name: /Zmień godziny/ })
    .first()
    .click();

  const field = page
    .locator('main input[aria-haspopup="dialog"]')
    .filter({ visible: true })
    .first();
  const picker = page.getByRole("dialog", { name: "Wybór godziny" });

  await field.focus();
  await expect(picker).toHaveCount(0);
  await field.pressSequentially("8.30");
  await field.press("Tab");
  await expect(field).toHaveValue("08:30");

  await field.focus();
  await field.pressSequentially("0915");
  await field.press("Tab");
  await expect(field).toHaveValue("09:15");

  await field.focus();
  await field.pressSequentially("8,3x");
  await field.press("Tab");
  await expect(
    page.getByText(
      "Nie rozpoznaliśmy godziny „8,3x”. Wpisz np. 9:15 albo 0915. Zostaje 09:15.",
    ),
  ).toBeVisible();
  await expect(field).toHaveValue("09:15");
  await expect(field).toHaveAttribute("aria-invalid", "true");

  // A click selects the shown time, so typing replaces it rather than appending.
  await field.click();
  await expect(picker).toBeVisible();
  await field.pressSequentially("1045");
  await field.press("Tab");
  await expect(field).toHaveValue("10:45");

  expectNoPageErrors(telemetry);
});
