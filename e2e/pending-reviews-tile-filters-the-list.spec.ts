import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// AUD-75. The "Oczekujące" count above the reviews list was a dead number; it
// now opens the list filtered to pending reviews, and clicked again clears it.
test("the pending reviews tile filters the list and clears the filter", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/opinie`);
  const pending = page.getByRole("link", { name: /Oczekujące/ });
  await expect(pending).not.toHaveAttribute("aria-current");

  await pending.click();
  await expect(page).toHaveURL(/\/opinie\?status=pending$/);
  await expect(pending).toHaveAttribute("aria-current", "true");

  await pending.click();
  await expect(page).toHaveURL(/\/opinie$/);
  await expect(pending).not.toHaveAttribute("aria-current");
});
