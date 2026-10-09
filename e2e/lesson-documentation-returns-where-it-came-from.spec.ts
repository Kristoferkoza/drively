import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * "Wróć do lekcji" on the documentation page always led to the upcoming list,
 * so the office working through the outstanding queue lost its tab and filter
 * after every entry, and an instructor got a "Historia" link that only said no.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

test("documentation opened from the outstanding queue returns to it with its filter", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  const queue = `${SCHOOL}/lekcje/do-uzupelnienia?stan=instructor_overdue`;
  await page.goto(queue);

  await page
    .getByRole("table")
    .getByRole("link", { name: /^Historia i korekty dokumentacji/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "Dokumentacja lekcji" })).toBeVisible();

  await page.getByRole("link", { name: "Wróć do lekcji" }).click();
  await expect(page).toHaveURL(queue);

  expectNoPageErrors(telemetry);
});

test("documentation opened from the history tab returns to it", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/lekcje/przeszle`);

  // A cancelled lesson has no documentation, so take the first menu that offers it.
  const history = page.getByRole("link", { name: "Historia i korekty" });
  const menus = page.getByRole("button", { name: "Akcje lekcji" });
  for (let index = 0; index < 8; index += 1) {
    await menus.nth(index).click();
    if (await history.isVisible()) break;
    await page.keyboard.press("Escape");
  }
  await history.click();
  await expect(page.getByRole("heading", { name: "Dokumentacja lekcji" })).toBeVisible();

  await page.getByRole("link", { name: "Wróć do lekcji" }).click();
  await expect(page).toHaveURL(`${SCHOOL}/lekcje/przeszle`);

  expectNoPageErrors(telemetry);
});

test("an instructor without the change history gets no link to it", async ({ page }) => {
  await signInAs(page, "instructor");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/lekcje/do-uzupelnienia`);

  const rows = page.getByRole("table").getByRole("row");
  await expect(rows.nth(1)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^Historia i korekty dokumentacji/ }),
  ).toHaveCount(0);
});

test("the document dialog closes once its save succeeds", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/kursanci/dokumenty`);

  // Saved with the values it already holds, so the demo document keeps its state.
  await page
    .getByRole("table")
    .getByRole("row")
    .filter({ hasText: "PKK" })
    .first()
    .getByRole("button", { name: "Obsłuż" })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Zapisz" }).click();

  await expect(page.getByText("Status dokumentu został zaktualizowany.")).toBeVisible();
  await expect(dialog).toBeHidden();

  expectNoPageErrors(telemetry);
});
