import { expect, test } from "@playwright/test";

/*
 * Reported on 2026-08-31 for the driver zone material list: "coś nie działa ze
 * scrollem na tej stronie".
 *
 * Both shells scroll an inner region (`#main-content`) rather than the
 * document, so nothing the browser does about scroll position on navigation
 * reaches it. Paging from the bottom of one page left the reader at the bottom
 * of the next, looking at the footer instead of the first row they had just
 * asked for; narrowing a filter did the same. Measured before the fix: 1471px
 * of scroll before paging and the same 1471px after.
 *
 * The list is a public route, so this needs no session.
 */
const MATERIALS = "/strefa-kierowcy/materialy";

const scrollTop = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const main = document.getElementById("main-content");
    return main ? Math.round(main.scrollTop) : -1;
  });

const scrollToBottom = async (page: import("@playwright/test").Page) => {
  await page.evaluate(() => {
    const main = document.getElementById("main-content");
    if (main) main.scrollTop = main.scrollHeight;
  });
  await expect.poll(() => scrollTop(page)).toBeGreaterThan(200);
};

test.describe("driver zone material list", () => {
  test("paging returns the reader to the top of the results", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(MATERIALS);
    await expect(page.getByText(/1-10 z \d+/).first()).toBeVisible();

    await scrollToBottom(page);
    await page.getByRole("button", { name: "Przejdź do następnej strony" }).click();

    await expect(page.getByText(/11-20 z \d+/).first()).toBeVisible();
    await expect.poll(() => scrollTop(page)).toBe(0);
  });

  test("narrowing a filter returns the reader to the top of the results", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(MATERIALS);
    await expect(page.getByText(/1-10 z \d+/).first()).toBeVisible();

    await scrollToBottom(page);
    await page.locator("#driver-zone-search").fill("egzamin");

    // The search is debounced, so the reset lands with the new result set.
    await expect.poll(() => scrollTop(page), { timeout: 10000 }).toBe(0);
  });
});
