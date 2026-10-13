import { expect, test, type Locator } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug, hasHorizontalOverflow } from "./helpers";
import { PHONE } from "./touch-targets";

// AUDPO-08. At 390 px the filter row squeezed every select to a share of its
// width, so a chosen value read "Nazwisko ..." or "Realiz...". The shared filter
// row now moves a control that does not fit to the next line. Saves nothing.
test.use({ viewport: PHONE });

const valueIsWhole = async (trigger: Locator) => {
  const value = trigger.locator('[data-slot="select-value"]');
  await expect(value).toBeVisible();
  const clipped = await value.evaluate(
    (element) => element.scrollWidth - element.clientWidth,
  );
  expect(clipped).toBeLessThanOrEqual(0);
};

test("the filter selects show their whole value on a phone", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/kursanci`);
  await valueIsWhole(page.getByRole("combobox", { name: "Sortowanie" }));

  await page.goto(`/szkoly/${slug}/lekcje/nadchodzace`);
  const category = page.getByRole("combobox", { name: "Kategoria" });
  await category.click();
  await page.getByRole("option", { name: "Tramwaj" }).click();
  await valueIsWhole(category);

  expect(await hasHorizontalOverflow(page)).toBe(false);
});

test("the back-to-sign-in link stays on one line on a phone", async ({
  page,
}) => {
  await page.goto("/zapomnialem-hasla");
  const link = page.getByRole("link", { name: "Powrót do logowania" });
  await expect(link).toBeVisible();
  // Only the words count: the arrow icon's box starts higher than the text.
  const lines = await link.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const tops = new Set<number>();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of Array.from(range.getClientRects())) {
        if (rect.width > 0) tops.add(Math.round(rect.top));
      }
    }
    return tops.size;
  });
  expect(lines).toBe(1);
});
