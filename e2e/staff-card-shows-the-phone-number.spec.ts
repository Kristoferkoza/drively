import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";

// A number read off the card has to be visible and selectable, not only behind a call link.
test("the staff card shows the phone number as text beside the call button", async ({
  page,
}) => {
  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/pracownicy");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/pracownicy/**");

  const card = page
    .locator('[data-slot="card"]')
    .filter({ hasText: "Dane kontaktowe" });
  const call = card.getByRole("link", { name: "Zadzwoń" });
  await expect(call).toBeVisible();

  const number = (await call.getAttribute("href"))?.replace("tel:", "") ?? "";
  expect(number).toMatch(/^\+?\d{9,}$/);
  const shown = card.getByText(/^\+?[\d ]{9,}$/);
  await expect(shown).toBeVisible();
  expect((await shown.textContent())?.replace(/\s/g, "")).toBe(number);
  await expect(shown.locator("xpath=ancestor::a")).toHaveCount(0);
  expect(
    await shown.evaluate((node) => getComputedStyle(node).userSelect),
  ).not.toBe("none");
});
