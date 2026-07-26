import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-FIN-02: the instalment schedule warns about arrears and never blocks the
// lesson — the school decides whether to keep teaching.
test("the instalment card states arrears without blocking anything", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/kursanci?szukaj=Dokumenty");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/formalnosci`);

  await expect(page.getByText("Raty i wpłaty")).toBeVisible();
  await expect(page.getByText(/Zaległość/)).toBeVisible();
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

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
