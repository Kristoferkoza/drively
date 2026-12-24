import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

/*
 * The hours cell in the school's pricing says two numbers and one unit, and it
 * has to say them on one line.
 *
 * It used to spell the sentence out, which needed 238 px in a column about 98 px
 * wide, so it broke onto four lines in the table and two in the card. What each
 * number counts moved to the column header, which the card below `md` reuses as
 * its field label.
 *
 * Counted as line boxes rather than by height: the row is as tall as its tallest
 * cell, so a one-line label sits in a 109 px cell and measuring the box would
 * say nothing about wrapping.
 */
const VIEWPORTS = [
  { width: 1280, height: 900 },
  { width: 360, height: 800 },
] as const;

test("the pricing hours label stays on one line", async ({ page }) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize(viewport);
    await page.goto(`/szkoly/${slug}/finanse/cennik`);

    // Both layouts are in the DOM and one of them is hidden, so the visible one
    // is the only one worth measuring.
    const label = page
      .getByText(/^\d+ \/ \d+\s*godz\.$/)
      .filter({ visible: true })
      .first();
    await expect(label).toBeVisible();

    const lineBoxes = await label.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getClientRects().length;
    });
    expect(lineBoxes, `the label wrapped at ${viewport.width} px`).toBe(1);

    const pageOverflow = await page.evaluate(() =>
      Math.round(
        document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    );
    expect(
      pageOverflow,
      `the page scrolls sideways at ${viewport.width} px`,
    ).toBe(0);
  }
});
