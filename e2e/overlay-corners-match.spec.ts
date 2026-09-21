import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// A window and the list it opens are one kind of layer, so they share a corner.
test("a dialog and the popover over the same page have the same radius", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/kursanci`);

  const radius = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => getComputedStyle(element).borderTopLeftRadius);

  await page.getByRole("combobox", { name: /Kategoria/ }).click();
  const popover = await radius(
    "[data-slot=popover-content], [data-slot=select-content]",
  );
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Zapisz kursanta" }).click();
  const dialog = await radius("[role=dialog]");

  expect(popover).toBe("16px");
  expect(dialog).toBe(popover);
});
