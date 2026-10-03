import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// A badge's word is what a screen reader announces for its cell. This reads the
// name the browser computes for each cell rather than an accessibility snapshot:
// an older Playwright MCP snapshot printed these cells empty over the same markup.

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const expectBadgeCellsAnnounced = async (page: Page, header: string) => {
  const table = page.getByRole("table");
  const headers = (await table.getByRole("columnheader").allTextContents()).map((text) => text.trim());
  const column = headers.indexOf(header);
  expect(column, `the table has a "${header}" column`).toBeGreaterThanOrEqual(0);

  const rows = table.getByRole("row").filter({ has: page.getByRole("cell") });
  const rowCount = await rows.count();
  let badgeCount = 0;
  for (let index = 0; index < rowCount; index += 1) {
    const cell = rows.nth(index).getByRole("cell").nth(column);
    const words = (await cell.locator('[data-slot="badge"]').allTextContents()).map((word) => word.trim());
    for (const word of words) {
      badgeCount += 1;
      await expect(cell, `row ${index + 1} announces "${word}"`).toHaveAccessibleName(
        new RegExp(`(^|\\s)${escapeRegExp(word)}(\\s|$)`),
      );
    }
  }
  expect(badgeCount, `the "${header}" column shows badges`).toBeGreaterThan(0);

  const { violations } = await new AxeBuilder({ page })
    .include("main table")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(violations.map((violation) => violation.id)).toEqual([]);
};

test.describe("staff badges", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the team list announces each member's status", async ({ page }) => {
    await signInAs(page, "owner");
    const schoolSlug = await firstSchoolSlug(page, "owner");

    await page.goto(`/szkoly/${schoolSlug}/pracownicy`);
    await expectBadgeCellsAnnounced(page, "Status");
  });

  test("the workload tab announces each instructor's categories", async ({ page }) => {
    await signInAs(page, "owner");
    const schoolSlug = await firstSchoolSlug(page, "owner");

    await page.goto(`/szkoly/${schoolSlug}/pracownicy/obciazenie`);
    await expectBadgeCellsAnnounced(page, "Kategorie");
  });
});
