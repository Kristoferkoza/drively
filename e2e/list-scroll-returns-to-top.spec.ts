import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";

/*
 * QA-31. Both shells scroll an inner region rather than the document, so
 * nothing the browser does about scroll position on navigation reaches it,
 * and `scrollResultsToTop` in `apps/web/src/lib/scroll-results.ts` puts the
 * reader back at the top after paging or filtering. Its first version scrolled
 * `#main-content`, which is the scroller only in the public shell; in the
 * panel the scroller is the parent of `main`, so the reset moved nothing.
 * Measured on 2026-09-05 on this list at 1440x600: 1027 px of scroll before
 * paging and the same 1027 px after. The earlier check of this fix ran on the
 * driver zone material list and left with it (SCOPE-01), which is how the
 * panel half went untested.
 *
 * The panel has no anonymous route with a long list, so this signs in as the
 * demo owner and uses the school's student list (seeded, more than one page).
 *
 * Only the panel half is measured here, on the owner's ruling of 2026-09-07.
 * Both long lists of the public shell, the driver zone materials and the
 * school search, sit behind flags switched off for the pilot, so a case for
 * that shell would guard a screen nobody can reach and would be carried for
 * the whole pilot. An `overflow-y` regression in `PublicSiteShell.tsx` would
 * therefore pass this suite today. That is accepted, and the second case
 * belongs in the change that switches those flags back on, when somebody is
 * looking at those screens anyway.
 */
const STUDENTS = "/szkoly/warszawa-autowera/kursanci";

// The element whose scroll position holds the list: the first element from
// `#main-content` upwards that is allowed to scroll and has something to
// scroll, the predicate `scrollResultsToTop` uses. Reading `main.scrollTop`
// alone is what made the old check blind to the panel, where `main` is
// `overflow: visible` and its `scrollTop` is always zero.
const scroller = (page: Page) =>
  page.evaluateHandle(() => {
    for (
      let node: HTMLElement | null = document.getElementById("main-content");
      node;
      node = node.parentElement
    ) {
      const { overflowY } = getComputedStyle(node);
      const scrolls = overflowY === "auto" || overflowY === "scroll";
      if (scrolls && node.scrollHeight > node.clientHeight) return node;
    }
    return null;
  });

const scrollTop = async (page: Page) =>
  (await scroller(page)).evaluate((el) => (el ? Math.round(el.scrollTop) : -1));

const scrollToBottom = async (page: Page) => {
  await (
    await scroller(page)
  ).evaluate((el) => {
    if (el) el.scrollTop = el.scrollHeight;
  });
  await expect.poll(() => scrollTop(page)).toBeGreaterThan(200);
};

test.describe("school students list", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 600 });
    await signInAs(page, "owner");
    await page.goto(STUDENTS);
    await expect(page.getByText(/1-10 z \d+/).first()).toBeVisible();
  });

  test("paging returns the reader to the top of the results", async ({
    page,
  }) => {
    await scrollToBottom(page);

    await page
      .getByRole("button", { name: "Przejdź do następnej strony" })
      .click();

    await expect(page.getByText(/11-20 z \d+/).first()).toBeVisible();
    await expect.poll(() => scrollTop(page)).toBe(0);
  });

  test("narrowing the search returns the reader to the top of the results", async ({
    page,
  }) => {
    await scrollToBottom(page);

    // One letter keeps more than a page of names, so the list still scrolls
    // and the reset has to do real work; the search is debounced, so the
    // reset lands with the new result set.
    await page.getByLabel("Szukaj kursanta").fill("a");

    await expect(page).toHaveURL(/szukaj=a/, { timeout: 10000 });
    await expect.poll(() => scrollTop(page), { timeout: 10000 }).toBe(0);
  });
});
