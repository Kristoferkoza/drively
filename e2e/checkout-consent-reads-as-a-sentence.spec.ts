import { expect, test } from "@playwright/test";
import { signInAs } from "./auth-state";

/*
 * Reported on 2026-08-31 on a school profile: the consent naming the regulamin
 * and the payment rules formats very oddly.
 *
 * The Label primitive is `flex items-center gap-2`, which is right for an icon
 * beside a word. Here the sentence is built from segments, so every span and
 * every link became its own flex item with a gap beside it and the consent
 * broke into columns: the longer link wrapped inside its own narrow item while
 * the rest of the sentence stood next to it as a separate block.
 */
test("the checkout consent reads as one sentence", async ({ page }) => {
  await signInAs(page, "student");
  await page.goto("/wyszukiwarka/szkoly?kategoria=B&miasto=Warszawa");

  const firstSchool = page.locator('a[href*="/wyszukiwarka/szkoly/"]').first();
  await expect(firstSchool).toBeVisible();
  await firstSchool.click();

  const consent = page
    .locator('[data-slot="label"]')
    .filter({ hasText: "Akceptuję" })
    .first();
  await expect(consent).toBeVisible();

  const shape = await consent.evaluate((label) => ({
    display: getComputedStyle(label).display,
    linkTops: [...label.querySelectorAll("a")].map((link) =>
      Math.round(link.getBoundingClientRect().top),
    ),
  }));

  expect(shape.display, "the consent must flow as text, not as a flex row").toBe("block");
  expect(shape.linkTops.length, "the consent names two documents").toBe(2);
  // Both documents are named side by side on one line of the sentence. As a
  // flex row they sat on different lines, because the longer link wrapped
  // inside its own item while the shorter one did not.
  expect(new Set(shape.linkTops).size, "both links belong to the same line").toBe(1);
});
