import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  demoPaperwork,
  expectNoPageErrors,
  signInWithCredentials,
  trackPageTelemetry,
} from "./helpers";

/*
 * A link inside content opens the item it names, not the general list or page
 * around it: the target is marked or scrolled to. Nothing is saved here.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

const candidate = {
  email: "candidate@drively.com",
  password: "StrongPass123!",
};

test("a lesson to confirm opens the settlement list with that lesson marked", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/operacje/rozliczenia`);

  const link = page.locator('a[href*="/lekcje/rozliczenia?jazda="]').first();
  const student = (await link.textContent())!.trim();
  await link.click();

  await expect(page).toHaveURL(
    /\/lekcje\/rozliczenia\?jazda=[0-9a-f-]{36}#jazda-/,
  );
  const marked = page.locator('[aria-current="true"]');
  await expect(marked).toHaveCount(1);
  await expect(marked).toContainText(student);
  await expect(marked).toBeInViewport();
  expectNoPageErrors(telemetry);
});

test("an empty school calendar week says so and opens the lesson calendar of that week", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  // Far enough ahead that the seed has no closure or extra day in it.
  await page.goto(`${SCHOOL}/szkola/kalendarz?dzien=2030-01-07`);

  await expect(page.getByText("Brak wyjątków w tym tygodniu")).toBeVisible();
  await page.getByRole("link", { name: "Kalendarz jazd" }).click();
  await expect(page).toHaveURL(/\/lekcje\/kalendarz\?dzien=2030-01-07$/);
  expectNoPageErrors(telemetry);
});

test("at 390 px the course card's instructor proposal opens the proposal", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await signInWithCredentials(page, demoPaperwork);
  await page.goto("/moje-kursy");

  await page.getByRole("link", { name: "Propozycja instruktora" }).click();
  await expect(page).toHaveURL(
    /\/moje-kursy\/[0-9a-f-]{36}#propozycja-instruktora$/,
  );
  await expect(
    page.getByRole("button", { name: "Akceptuję zmianę" }),
  ).toBeInViewport();
  expectNoPageErrors(telemetry);
});

test("at 390 px the pending join request opens the requests, not the school picker", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await signInWithCredentials(page, candidate);
  await page.goto("/strona-glowna");

  await page.getByRole("link", { name: /^Sprawdź prośb/ }).click();
  await expect(page).toHaveURL(/\/szkoly#prosby-o-dolaczenie$/);
  await expect(
    page.getByRole("heading", { name: "Prośby o dołączenie" }),
  ).toBeInViewport();
  expectNoPageErrors(telemetry);
});
