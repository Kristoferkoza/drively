import { expect, test, type Locator } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug, hasHorizontalOverflow } from "./helpers";

// At 390 px the day's hours sat between the day and its toggle and broke word
// by word, and the lesson print kept its two-column grid of 42/58 pairs.
// Measures only: the schedule form is never saved.
test.use({ viewport: { width: 390, height: 844 } });

const lineCount = (locator: Locator) =>
  locator.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const tops = new Set(
      [...range.getClientRects()].map((rect) => Math.round(rect.top)),
    );
    return tops.size;
  });

test("a day with two ranges keeps them on one line at 390 px", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/szkola/moj-grafik`);

  // The nearest bordered box around a day checkbox is that day's row, not the card.
  const day = page
    .getByRole("checkbox", { checked: true })
    .first()
    .locator("xpath=ancestor::div[contains(@class, 'rounded-lg')][1]");
  await day.getByRole("button", { name: "Zmień godziny" }).click();
  await day.getByRole("button", { name: "Dodaj przerwę w ciągu dnia" }).click();

  const summary = day.locator("p.tabular-nums").first();
  await expect(summary).toHaveText(
    /^\d\d:\d\d - \d\d:\d\d, \d\d:\d\d - \d\d:\d\d$/,
  );
  expect(await lineCount(summary)).toBe(1);
  expect(await hasHorizontalOverflow(page)).toBe(false);
});

test("a closed day and its collapse toggle do not overlap at 390 px", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/szkola/moj-grafik`);

  // The nearest bordered box around a day checkbox is that day's row, not the card.
  const day = page
    .getByRole("checkbox", { checked: false })
    .first()
    .locator("xpath=ancestor::div[contains(@class, 'rounded-lg')][1]");
  await day.getByRole("button", { name: "Zmień godziny" }).click();

  const closed = day.locator("p.tabular-nums").first();
  await expect(closed).toHaveText("Zamknięte");
  const label = await closed.evaluate((node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
    };
  });
  const toggle = await day.getByRole("button", { name: "Zwiń" }).boundingBox();
  expect(toggle).not.toBeNull();
  const overlaps =
    label.left < toggle!.x + toggle!.width &&
    toggle!.x < label.right &&
    label.top < toggle!.y + toggle!.height &&
    toggle!.y < label.bottom;
  expect(overlaps, "„Zamknięte” sits under „Zwiń”").toBe(false);
});

test("the lesson print stacks each label above its value at 390 px", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/lekcje/do-uzupelnienia`);
  await page.getByRole("button", { name: "Dokumentacja" }).first().click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Historia, korekty i wydruk" })
    .click();
  await page.waitForURL(/\/dokumentacja(\?|$)/);
  await page.getByRole("link", { name: "Otwórz widok wydruku" }).click();
  await page.waitForURL(/\/wydruk(\?|$)/);

  const rows = page.locator(".print-row");
  await expect(rows.first()).toBeVisible();
  const sideBySide = await rows.evaluateAll((nodes) =>
    nodes
      .filter((node) => {
        const term = node.querySelector("dt")?.getBoundingClientRect();
        const value = node.querySelector("dd")?.getBoundingClientRect();
        return term && value && value.top < term.bottom - 1;
      })
      .map((node) => node.querySelector("dt")?.textContent),
  );
  expect(sideBySide, "labels still beside their values").toEqual([]);
  expect(await hasHorizontalOverflow(page)).toBe(false);
});
