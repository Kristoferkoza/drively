import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// AUDPO-67. The fleet totals sit in the area header, counted by the backend
// function the hub tile reads, and the availability tab is gone until the
// booking calendar. Saves nothing.
for (const tab of ["", "/serwis"]) {
  test(`the vehicles header shows the fleet totals on ${tab || "the fleet tab"}`, async ({
    page,
  }) => {
    await signInAs(page, "owner");
    const slug = await firstSchoolSlug(page, "owner");
    await page.goto(`/szkoly/${slug}/pojazdy${tab}`);

    for (const label of ["Aktywne", "W serwisie", "Wycofane"]) {
      await expect(
        page.getByRole("term").filter({ hasText: label }),
      ).toBeVisible();
    }
    await expect(page.getByRole("link", { name: "Dostępność" })).toHaveCount(0);
  });
}

test("the old availability address answers not found", async ({ page }) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  const response = await page.goto(`/szkoly/${slug}/pojazdy/dostepnosc`);

  expect(response?.status()).toBe(404);
});
