import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// The demo instructor may view the school's settings but not edit them, so the
// "Szkoła" tile opened "Dane szkoły" and their own schedule was the last tab.

test("an instructor opening the school area lands on their own schedule", async ({
  page,
}) => {
  await signInAs(page, "instructor");
  const slug = await firstSchoolSlug(page, "instructor");

  await page.goto(`/szkoly/${slug}/szkola`);
  await page.waitForURL(/\/szkola\/moj-grafik$/);

  const tabs = page.getByRole("navigation", { name: "Zakładki: Szkoła" });
  await expect(tabs.getByRole("link").first()).toHaveText(
    "Grafik i dostępność",
  );
  await expect(
    page.getByRole("heading", { level: 2, name: /^Grafik i dostępność: \S/ }),
  ).toBeVisible();
  await expect(page.getByText(/To Twój grafik instruktora/)).toContainText(
    "Godzinach pracy",
  );
});

test("the school working hours refusal links an instructor to their schedule", async ({
  page,
}) => {
  await signInAs(page, "instructor");
  const slug = await firstSchoolSlug(page, "instructor");

  await page.goto(`/szkoly/${slug}/szkola/godziny-pracy`);

  await expect(
    page.getByRole("link", { name: "Przejdź do swojego grafiku" }),
  ).toHaveAttribute("href", `/szkoly/${slug}/szkola/moj-grafik`);
});

test("the school's hours and an instructor's schedule carry different titles", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/szkola/godziny-pracy`);
  await expect(
    page.getByRole("heading", { level: 2, name: "Godziny pracy" }),
  ).toBeVisible();

  await page.goto(`/szkoly/${slug}/szkola/moj-grafik`);
  await expect(
    page.getByRole("heading", { level: 2, name: /^Grafik i dostępność: \S/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Otwórz godziny pracy szkoły" }),
  ).toHaveAttribute("href", `/szkoly/${slug}/szkola/godziny-pracy`);
});
