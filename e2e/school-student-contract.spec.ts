import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-LEX-02: the contract is reached from the completion package, prints
// cleanly and never claims a legal review nobody has done.
test("the training contract opens from the package and prints", async ({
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
  await page.goto(`${coursePath}/umowa`);

  await expect(page.getByText("§ 1. Strony umowy")).toBeVisible();
  await expect(page.getByText("§ 3. Wynagrodzenie")).toBeVisible();
  await expect(page.getByText(/wzór roboczy/)).toBeVisible();
  // The instalment schedule from FIN-02 is what the contract states.
  await expect(page.getByText("Zaliczka przy zapisie")).toBeVisible();

  // L26-LEX-01: the notice informs, it does not ask for consent.
  await expect(
    page.getByText("§ 5. Informacja o przetwarzaniu danych osobowych"),
  ).toBeVisible();
  await expect(page.getByText(/art. 17 ust. 3 lit. b/)).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: /Drukuj/ })).toBeHidden();
  await expect(page.getByText("§ 1. Strony umowy")).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
