import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * "+1 więcej do zaplanowania" looked like a link and was a paragraph, the first
 * lesson tab cut its own list at four, and "Zaplanuj" opened the general list
 * of upcoming lessons, where the learner had to be picked again.
 */
const SCHOOL = "/szkoly/warszawa-autowera";
const FIRST_LESSON_LIST = `${SCHOOL}/kursanci?postep=first_lesson_pending`;
// The dashboard payload previews this many learners per queue.
const BACKEND_PREVIEW = 6;

test("the first lesson card's +N and header open the same full list", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/operacje`);

  await expect(
    page.locator(`a[href="${FIRST_LESSON_LIST}"]`).first(),
  ).toBeVisible();
  const more = page.getByRole("link", { name: /więcej do zaplanowania$/ });
  if ((await more.count()) > 0) {
    await expect(more).toHaveAttribute("href", FIRST_LESSON_LIST);
  }
  await expect(
    page.locator("p", { hasText: /więcej (do zaplanowania|w kolejce)$/ }),
  ).toHaveCount(0);

  expectNoPageErrors(telemetry);
});

test("the first lesson tab is not cut at four and plans a learner directly", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/operacje/pierwsza-jazda`);

  const plan = page.getByRole("link", { name: "Zaplanuj", exact: true });
  await expect(plan.first()).toBeVisible();
  const rows = await plan.count();
  const more = await page
    .getByRole("link", { name: /więcej do zaplanowania$/ })
    .count();
  // Only what the backend left out of its preview is counted, never a cut of the tab.
  if (more > 0) expect(rows).toBe(BACKEND_PREVIEW);

  await plan.first().click();
  await expect(page).toHaveURL(/\/kursanci\/[0-9a-f-]{36}\/lekcje\?planuj=1$/);
  await expect(
    page.getByRole("dialog", { name: "Zaplanuj jazdę" }),
  ).toBeVisible();

  expectNoPageErrors(telemetry);
});
