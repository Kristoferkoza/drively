import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// AUDPO-07. The header offered a new car on the availability and service tabs
// too, where the car it adds does not appear. Saves nothing.
test("the add vehicle button is only on the fleet tab", async ({ page }) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  const addVehicle = page.getByRole("button", { name: "Dodaj pojazd" });

  await page.goto(`/szkoly/${slug}/pojazdy`);
  await expect(addVehicle).toBeVisible();

  for (const tab of ["dostepnosc", "serwis"]) {
    await page.goto(`/szkoly/${slug}/pojazdy/${tab}`);
    await expect(
      page.getByRole("heading", { name: "Pojazdy", exact: true }),
    ).toBeVisible();
    await expect(addVehicle).toHaveCount(0);
  }
});
