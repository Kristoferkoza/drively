import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * On a phone four full-width counters filled the first screen of the student,
 * document, exam and order lists, and the row a person came for began a screen
 * lower. Part of it was the tile label losing its 10px size inside `cn()`.
 */
const SCHOOL = "/szkoly/warszawa-autowera";
// Enough of the first card to read its heading line.
const READABLE = 24;

const firstRowTop = async (page: Page) => {
  const row = page.locator("main ul.flex.flex-col.gap-3 > li").first();
  await expect(row).toBeVisible();
  const box = await row.boundingBox();
  return box?.y ?? Number.POSITIVE_INFINITY;
};

const bottomBarTop = async (page: Page) => {
  const box = await page
    .getByRole("navigation", { name: "Nawigacja główna" })
    .boundingBox();
  return box?.y ?? 844;
};

test.describe("at 390 px", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const path of [
    "kursanci",
    "kursanci/dokumenty",
    "kursanci/egzaminy",
    "finanse/zamowienia",
  ]) {
    test(`the first row of ${path} is on the first screen`, async ({
      page,
    }) => {
      const telemetry = trackPageTelemetry(page);
      await signInAs(page, "owner");
      await page.goto(`${SCHOOL}/${path}`);

      expect((await firstRowTop(page)) + READABLE).toBeLessThanOrEqual(
        await bottomBarTop(page),
      );

      expectNoPageErrors(telemetry);
    });
  }

  test("the counters share a row two by two", async ({ page }) => {
    await signInAs(page, "owner");
    await page.goto(`${SCHOOL}/kursanci`);

    const tiles = page.locator("main .grid.grid-cols-2 > *");
    await expect(tiles).toHaveCount(4);
    const [first, second] = await Promise.all([
      tiles.nth(0).boundingBox(),
      tiles.nth(1).boundingBox(),
    ]);
    expect(first?.y).toBe(second?.y);
  });
});

test("an instructor sees only the counters they can act on", async ({
  page,
}) => {
  await signInAs(page, "instructor");
  await page.goto(`${SCHOOL}/kursanci`);

  await expect(page.getByText("Twoi kursanci", { exact: true })).toBeVisible();
  await expect(page.getByText("Bez instruktora", { exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByText("Płatności do sprawdzenia", { exact: true }),
  ).toHaveCount(0);
});

test("the counters name the whole school and a search leaves them as they were", async ({
  page,
}) => {
  await signInAs(page, "owner");
  await page.goto(`${SCHOOL}/kursanci`);

  const total = page
    .locator("main .grid > *")
    .filter({ hasText: "Kursanci w szkole" });
  const before = (await total.textContent()) ?? "";
  expect(before).toMatch(/\d/);

  await page.goto(`${SCHOOL}/kursanci?szukaj=nikt-taki-nie-istnieje`);
  await expect(total).toHaveText(before);
});
