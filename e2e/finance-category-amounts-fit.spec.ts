import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// The category card sits in the narrow right column at xl, and three tiles a
// row there left about 100 px for a five-digit amount.
test.use({ viewport: { width: 1440, height: 900 } });

test("the category amounts fit their tiles at 1440 px", async ({ page }) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/finanse`);

  const card = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Przychód według kategorii" });
  const amounts = card.locator("p.text-lg");
  await expect(amounts.first()).toBeVisible();

  const overflows = await amounts.evaluateAll((nodes) =>
    nodes
      .map((node) => {
        const tile = node.closest(".border") as HTMLElement;
        const amount = node.getBoundingClientRect();
        const box = tile.getBoundingClientRect();
        return {
          text: node.textContent,
          overflow:
            node.scrollWidth > node.clientWidth || amount.right > box.right,
        };
      })
      .filter((item) => item.overflow)
      .map((item) => item.text),
  );
  expect(overflows, "amounts sticking out of their tile").toEqual([]);

  const pageOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(pageOverflow).toBeLessThanOrEqual(0);
});
