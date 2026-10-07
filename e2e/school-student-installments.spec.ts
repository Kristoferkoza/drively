import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-FIN-02: the instalment schedule warns about arrears and never blocks the
// lesson, the school decides whether to keep teaching.
test("the instalment card states arrears without blocking anything", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/kursanci?szukaj=Dokumenty");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/formalnosci`);

  await expect(page.getByText("Raty i wpłaty")).toBeVisible();
  // The card states the amount; the header badge reads the same course as overdue.
  await expect(page.getByText(/Zaległość\s\d/)).toBeVisible();
  await expect(page.getByText("Zaległość", { exact: true })).toBeVisible();
  await expect(
    page.getByText(/jazdy planujesz dalej/),
  ).toBeVisible();

  // The dialog collects the instalment; the date is a segmented field, not a
  // native date input (project rule).
  await page.getByRole("button", { name: "Dodaj ratę" }).first().click();
  await expect(
    page.getByRole("dialog").getByText("Nowa rata"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Anuluj" }).click();

  expectNoPageErrors(telemetry);
});

test("the roster reads a course's payment from its instalments, not the checkout alone", async ({
  page,
}) => {
  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/kursanci?platnosc=OVERDUE");

  const badges = page.locator("tbody").getByText(/^(Zaległość|Opłacona|Częściowo opłacona|Brak wpłat)$/);
  await expect(badges.first()).toBeVisible();
  for (const label of await badges.allTextContents()) {
    expect(label).toBe("Zaległość");
  }
  await expect(page.getByText("Brak płatności")).toHaveCount(0);
});
