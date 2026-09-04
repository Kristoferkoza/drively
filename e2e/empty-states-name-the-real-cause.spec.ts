import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// QA-02. An empty list has two very different causes and the screen has to say
// which one it is. "Nothing here yet" invites the first document, the first
// payment, the first review. "Your filter matched nothing" invites clearing
// the filter. Printing the second when no filter is set sends a fresh school
// looking for a filter it never set.
//
// The wording is not asserted, only what it blames: copy gets rewritten, the
// rule does not.
const BLAMES_A_FILTER = /filtr|kryteri/i;

/** The empty state on screen, or null when the list actually has rows. */
async function emptyStateText(page: import("@playwright/test").Page) {
  // Every empty state on these screens renders through the shared component,
  // whose title is a heading and whose description is the paragraph under it.
  const empty = page.locator("h2, h3").filter({ hasText: /^Brak / });
  if ((await empty.count()) === 0) return null;

  const container = empty.first().locator("xpath=ancestor::div[1]");
  return (await container.innerText()).replace(/\s+/g, " ");
}

test.describe("an empty list names the cause it actually has", () => {
  test("no filter set, so nothing blames a filter", async ({ page }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");

    // Bare URLs on purpose: this is the fresh-account path the audit row
    // describes. A screen with rows returns null and passes trivially, which
    // is correct, the rule only has something to say when the list is empty.
    const screens = [
      `/szkoly/${slug}/kursanci/dokumenty`,
      `/szkoly/${slug}/opinie`,
      `/szkoly/${slug}/finanse`,
      `/szkoly/${slug}/finanse/platnosci`,
      `/szkoly/${slug}/lekcje/nadchodzace`,
    ];

    for (const screen of screens) {
      await page.goto(screen);
      const text = await emptyStateText(page);
      if (text === null) continue;

      expect(text, `pusty stan na ${screen} obwinia filtry, choć żaden nie jest ustawiony`).not.toMatch(
        BLAMES_A_FILTER,
      );
    }
  });

  test("a filter that matches nothing says so", async ({ page }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");

    // The other half, and the half that keeps the fix honest: dropping the
    // filter-aware copy altogether would pass the test above and fail here.
    // All four narrow by a free-text search rather than by an enum. An
    // out-of-range enum value (`ocena=0`) is discarded server-side and the
    // full list comes back, which measures the parser instead of the copy.
    const nobody = "zzzznieistniejacakursantka";
    const screens = [
      `/szkoly/${slug}/kursanci/dokumenty?szukaj=${nobody}`,
      `/szkoly/${slug}/opinie?szukaj=${nobody}`,
      `/szkoly/${slug}/finanse/platnosci?szukaj=${nobody}`,
      `/szkoly/${slug}/lekcje/nadchodzace?szukaj=${nobody}`,
    ];

    for (const screen of screens) {
      await page.goto(screen);
      const text = await emptyStateText(page);
      expect(text, `filtr na ${screen} niczego nie znalazł, a ekran nie pokazał pustego stanu`).not.toBeNull();

      expect(text!, `pusty stan na ${screen} nie mówi, że to filtr wyciął dane`).toMatch(
        BLAMES_A_FILTER,
      );
    }
  });
});
