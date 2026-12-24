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
  await expect(
    page.getByRole("heading", { name: "Dokumentacja jazdy" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Wróć do lekcji" }).click();
  await expect(page).toHaveURL(queue);

  expectNoPageErrors(telemetry);
});

test("documentation opened from the history tab returns to it", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  // History leads with today's lessons awaiting settlement, and only a completed
  // one has documentation, so walk the pages until a completed lesson shows up.
  const completed = page
    .locator("div.bg-muted")
    .filter({ hasText: /Zakończon/ })
    .filter({ has: page.getByRole("button", { name: "Akcje lekcji" }) })
    .first();
  let historyPage = "";
  for (let pageNumber = 1; pageNumber <= 6; pageNumber += 1) {
    historyPage = `${SCHOOL}/lekcje/przeszle?strona=${pageNumber}`;
    await page.goto(historyPage);
    await expect(
      page.getByRole("button", { name: "Akcje lekcji" }).first(),
    ).toBeVisible();
    if (await completed.count()) break;
  }

  await completed.getByRole("button", { name: "Akcje lekcji" }).click();
  await page.getByRole("link", { name: "Historia i korekty" }).click();
  await expect(
    page.getByRole("heading", { name: "Dokumentacja jazdy" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Wróć do lekcji" }).click();
  await expect(page).toHaveURL(historyPage);

  expectNoPageErrors(telemetry);
});

test("an instructor without the change history gets no link to it", async ({
  page,
}) => {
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
    .getByRole("button", { name: "Zmień status" })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Zapisz" }).click();

  await expect(
    page.getByText("Status dokumentu został zaktualizowany."),
  ).toBeVisible();
  await expect(dialog).toBeHidden();

  expectNoPageErrors(telemetry);
});
