import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-FIN-03 + L26-FIN-04: hours per instructor on their own tab, so that
// "rozliczenie" stops meaning three different things at once.
test("the instructor payouts tab reports hours and amounts", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/finanse/instruktorzy");

  await expect(page.getByText("Rozliczenie instruktorów")).toBeVisible();
  // Its own tab, apart from the Drively payouts the pilot keeps behind the marketplace flag.
  await expect(
    page.getByRole("link", { name: "Wypłaty instruktorów" }),
  ).toBeVisible();
  // The owner sees money, so the money columns must be there.
  await expect(
    page.getByRole("columnheader", { name: "Do wypłaty" }),
  ).toBeVisible();

  expectNoPageErrors(telemetry);
});

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

// AUD-53: the owner picks the period and agrees a rate on the card itself.
test("the owner chooses the payout period and sets an instructor's rate", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");

  const today = new Date();
  const longAgo = new Date(today.getTime() - 120 * 24 * 60 * 60 * 1000);
  await page.goto(
    `/szkoly/warszawa-autowera/finanse/instruktorzy?od=${isoDay(longAgo)}&do=${isoDay(today)}`,
  );

  // With no rate agreed the card says so once, not in every row.
  await expect(page.getByText("Suma kwot nieznana")).toHaveCount(1);
  await expect(page.getByText("Brak ustalonej stawki")).toHaveCount(0);

  await page.getByRole("button", { name: "Ustaw stawkę" }).first().click();
  const dialog = page.getByRole("dialog", { name: /^Stawka godzinowa:/ });
  await dialog.getByLabel("Stawka za godzinę (zł)").fill("80");
  await dialog.getByRole("button", { name: "Zapisz stawkę" }).click();
  await expect(
    page.getByText("Stawka zapisana. Kwoty do wypłaty są przeliczone."),
  ).toBeVisible();
  await expect(page.getByText(/80.*\/h/).first()).toBeVisible();

  // Put the seed back as it was: an empty field clears the rate.
  await page.getByRole("button", { name: "Zmień" }).first().click();
  await dialog.getByLabel("Stawka za godzinę (zł)").fill("");
  await dialog.getByRole("button", { name: "Zapisz stawkę" }).click();
  await expect(page.getByText("Stawka usunięta.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Zmień" })).toHaveCount(0);

  await page.getByRole("button", { name: "Poprzedni miesiąc" }).click();
  await page.waitForURL(/od=\d{4}-\d{2}-01&do=\d{4}-\d{2}-\d{2}/);
  await expect(
    page.getByRole("button", { name: "Poprzedni miesiąc" }),
  ).toHaveAttribute("aria-pressed", "true");

  expectNoPageErrors(telemetry);
});
