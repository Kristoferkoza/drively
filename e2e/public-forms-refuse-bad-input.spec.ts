import { expect, test } from "@playwright/test";

import { demoOwner } from "./helpers";

/*
 * The three forms a stranger can submit, given input they should refuse.
 *
 * The sweep in `panel-sweep.spec.ts` measures a screen as it arrives and never
 * types into it, so a form that swallows a bad value in silence, or throws
 * instead of answering, passes every audit there is. What each form has to do
 * is the same: stay where it is, and say why in words the person can read.
 *
 * A wrong password is deliberately checked against a real demo account. The
 * refusal for an unknown address and the refusal for a wrong password have to
 * read alike, otherwise the form tells a stranger which addresses hold an
 * account.
 */

test.describe("public forms refuse bad input", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("signing in with a wrong password stays put and says so", async ({
    page,
  }) => {
    await page.goto("/logowanie");
    await page.locator("input[type=email]").fill(demoOwner.email);
    await page.locator("input[type=password]").fill("na-pewno-nie-to-haslo");
    await page.locator("button[type=submit]").click();

    const alert = page.getByRole("alert").first();
    await expect(alert).toBeVisible();
    await expect(alert).not.toBeEmpty();
    await expect(page).toHaveURL(/\/logowanie/);
  });

  test("registration refuses to leave a step it could not accept", async ({
    page,
  }) => {
    await page.goto("/rejestracja");
    await page.locator('input[name="firstName"]').fill("A");
    await page.locator('input[name="phone"]').fill("nie-telefon");
    await page.getByRole("button", { name: /dalej|kontynuuj/i }).click();

    // The wizard keeps the person on the step it refused, so the fields it
    // rejected are the ones still on screen.
    await expect(page.locator('[aria-invalid="true"]').first()).toBeVisible();
    await expect(page.locator('input[name="firstName"]')).toBeVisible();
    await expect(page).toHaveURL(/\/rejestracja/);
  });

  test("the password reminder refuses a malformed address", async ({
    page,
  }) => {
    await page.goto("/zapomnialem-hasla");
    await page.locator('input[name="email"]').fill("nie-jest-adresem");
    await page.locator("button[type=submit]").click();

    const refused = page
      .locator('[aria-invalid="true"], [role="alert"]')
      .first();
    await expect(refused).toBeVisible();
    await expect(page).toHaveURL(/\/zapomnialem-hasla/);
  });
});
