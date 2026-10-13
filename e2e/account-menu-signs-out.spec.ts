import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  demoOwner,
  demoStudent,
  firstSchoolSlug,
  hasHorizontalOverflow,
} from "./helpers";
import { PHONE, undersizedTargets } from "./touch-targets";

// AUD-76. Signing out took three clicks on a desktop and four on a phone, all
// through Profil > Akcje, and nothing in the panel said who was signed in.
// Signing out here clears only this test's cookies: the stored session holds
// no refresh token, so the backend session the other specs share survives.
test("the sidebar names who is signed in and signs out in two clicks at 1440", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/lekcje/nadchodzace`);

  const sidebar = page.locator("aside");
  const account = sidebar.getByRole("button", { name: demoOwner.email });
  await expect(account).toBeVisible();

  await account.click();
  await page.getByRole("button", { name: "Wyloguj się" }).click();
  await expect(page).toHaveURL(/\/logowanie/);
});

test("the More sheet names who is signed in and signs out in two clicks at 390", async ({
  page,
}) => {
  await page.setViewportSize(PHONE);
  await signInAs(page, "student");
  await page.goto("/strona-glowna");

  await page.getByRole("button", { name: "Pokaż więcej widoków" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText(demoStudent.email)).toBeVisible();
  const logout = sheet.getByRole("button", { name: "Wyloguj się" });
  await logout.scrollIntoViewIfNeeded();
  await expect(logout).toBeVisible();

  const small = await undersizedTargets(page);
  expect(small.filter((target) => target.label === "Wyloguj się")).toEqual([]);
  expect(await hasHorizontalOverflow(page)).toBe(false);

  await logout.click();
  await expect(page).toHaveURL(/\/logowanie/);
});
