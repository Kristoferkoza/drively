import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  FRESH_SCHOOL_SLUG,
  demoFreshOwner,
  firstSchoolSlug,
  signInWithCredentials,
} from "./helpers";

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
    // The fresh-account path the audit row describes, on the account the seed
    // keeps fresh: the AUTOWERA owner has rows on every one of these screens,
    // so signed in as them the empty state never showed and nothing was
    // asserted (QA-34). A direct sign-in rather than a stored session, because
    // this is the only spec that needs the account.
    await signInWithCredentials(page, demoFreshOwner);
    const slug = FRESH_SCHOOL_SLUG;

    // Bare URLs on purpose: no filter is set, so the only honest empty state
    // is the "nothing here yet" one.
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
      expect(
        text,
        `${screen} shows no empty state although the school has no data yet`,
      ).not.toBeNull();

      expect(text!, `pusty stan na ${screen} obwinia filtry, choć żaden nie jest ustawiony`).not.toMatch(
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
