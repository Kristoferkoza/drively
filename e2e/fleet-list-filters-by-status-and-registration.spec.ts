import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// The demo school has one retired car among active and serviced ones. Saves nothing.
test("the fleet narrows to a status and to one registration number", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/pojazdy`);

  // From md up the table is the visible copy of every row.
  const rows = page.locator("table tbody tr");
  await expect(rows.filter({ hasNotText: "Wycofany" })).not.toHaveCount(0);

  await page.getByRole("combobox", { name: "Status pojazdu" }).click();
  await page.getByRole("option", { name: "Wycofany" }).click();
  await page.waitForURL(/[?&]status=RETIRED/);
  await expect(rows.filter({ hasNotText: "Wycofany" })).toHaveCount(0);
  await expect(rows).not.toHaveCount(0);

  const registration = (
    await rows
      .first()
      .locator("td")
      .first()
      .locator("span")
      .first()
      .textContent()
  )?.trim();
  expect(
    registration,
    "the retired car has a registration number",
  ).toBeTruthy();

  await page.getByRole("combobox", { name: "Status pojazdu" }).click();
  await page.getByRole("option", { name: "Każdy status" }).click();
  await page.getByLabel("Szukaj pojazdu").fill(registration!);
  await page.waitForURL(
    (url) => url.searchParams.get("szukaj") === registration,
  );
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(registration!);

  await page.getByLabel("Szukaj pojazdu").fill("ZZZ 99999");
  await expect(
    page.getByText("Brak pojazdów dla wybranych filtrów"),
  ).toBeVisible();
  await expect(page.getByLabel("Szukaj pojazdu")).toBeVisible();
});
