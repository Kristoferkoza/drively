import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";

// Signing out in another tab drops the cookies this tab still holds a form for;
// the save then has to land on the login form with the way back, not a toast.
test("a save after the session ended leads to sign in and back", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.goto("/profil/dane");

  await page.getByRole("button", { name: "Edytuj" }).click();
  await page
    .getByRole("checkbox", { name: /Potwierdzam, że podane informacje/ })
    .check();
  await page.context().clearCookies();
  await page.getByRole("button", { name: "Zapisz" }).click();

  await page.waitForURL(/\/logowanie\?next=%2Fprofil%2Fdane/);
  await expect(page.getByRole("button", { name: "Zaloguj się" })).toBeVisible();
});
