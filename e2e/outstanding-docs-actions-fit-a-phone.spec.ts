import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// POKAZ-09. On a phone each outstanding entry is a card. Its actions were listed as
// the value of an "Akcje" label, which drew over the first button, and the three
// buttons ran past both edges of the card. They are now an action row that wraps.
test("on a phone the outstanding list keeps its actions inside each card", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/lekcje/do-uzupelnienia`);

  const learner = page
    .locator('a[aria-label^="Karta kursanta"]:visible')
    .first();
  await expect(learner).toHaveText("Kursant");

  const geometry = await learner.evaluate((link) => {
    const card = link.closest("li");
    const box = card?.getBoundingClientRect();
    return {
      left: box?.left ?? Number.NaN,
      right: box?.right ?? Number.NaN,
      labelledAkcje: [...(card?.querySelectorAll("dt") ?? [])].some(
        (term) => term.textContent?.trim() === "Akcje",
      ),
      buttons: [...(link.parentElement?.children ?? [])].map((button) => {
        const rect = button.getBoundingClientRect();
        return { left: rect.left, right: rect.right };
      }),
    };
  });

  expect(geometry.labelledAkcje).toBe(false);
  expect(geometry.buttons.length).toBeGreaterThan(1);
  for (const button of geometry.buttons) {
    expect(button.left).toBeGreaterThanOrEqual(geometry.left);
    expect(button.right).toBeLessThanOrEqual(geometry.right);
  }
});
