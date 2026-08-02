import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-DOC-07 slice 2/2: art. 27 allows electronic course records except the
// certificate, so the printed sheet is the only form the law recognises. The
// demo seed issues one for the student who meets every statutory condition.
test("an issued certificate opens as a printable document", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/kursanci?szukaj=Zdany");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/formalnosci`);

  await page.getByRole("link", { name: "Otwórz wydruk zaświadczenia" }).click();
  await page.waitForURL("**/zaswiadczenie");

  await expect(
    page.getByRole("heading", { level: 2, name: "Zaświadczenie o ukończeniu szkolenia" }),
  ).toBeVisible();
  await expect(page.getByText("art. 27 ust. 4-5")).toBeVisible();
  // L26-DOC-09: the sheet names the template version it came from, so two
  // certificates printed months apart can be told apart without comparing prose.
  await expect(page.getByText(/układ roboczy/)).toBeVisible();
  await expect(page.getByText(/wersja szablonu \d+/)).toBeVisible();
  await expect(
    page.getByText("Podpis kierownika ośrodka szkolenia kierowców"),
  ).toBeVisible();

  // Chrome disappears in print so the sheet carries only the document.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: /Drukuj/ })).toBeHidden();
  await expect(page.getByText("art. 27 ust. 4-5")).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
