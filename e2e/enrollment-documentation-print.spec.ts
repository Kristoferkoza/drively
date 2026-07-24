import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-DOC-03 s3: trasa wydruku karty zajęć renderuje dokument z jawną wersją
// wzoru i działa w medium print. Etykieta „zgodny" celowo nie istnieje —
// zgodność z załącznikiem nr 3 czeka na akceptację praktyków OSK.
test("wydruk karty zajęć niesie dokument i jawną wersję wzoru", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  // Do trasy wydruku przez realną nawigację panelu (slug + uuid z danych demo).
  await page.goto("/szkoly");
  await page.locator('a[href^="/szkoly/"]').first().click();
  await page.waitForURL("**/szkoly/**");
  const schoolUrl = new URL(page.url());
  await page.goto(`${schoolUrl.pathname}/kursanci`);
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const printPath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${printPath}/dokumentacja/wydruk`);

  const root = page.locator("[data-enrollment-documentation-card-root]");
  await expect(root).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Zbiorcza dokumentacja jazd kursanta" }),
  ).toBeVisible();

  // Jawna wersja wzoru na dokumencie (ekran).
  const templateLine = page.locator(
    "[data-enrollment-documentation-card-template]",
  );
  await expect(templateLine).toBeVisible();
  await expect(templateLine).toContainText("załącznik nr 3");
  await expect(templateLine).toContainText("układ roboczy");

  // Produkt nigdzie nie twierdzi „zgodny" przed akceptacją praktyków.
  await expect(root).not.toContainText("zgodny z załącznikiem");

  // Medium print: dokument i wersja wzoru pozostają w wydruku.
  await page.emulateMedia({ media: "print" });
  await expect(root).toBeVisible();
  await expect(templateLine).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  expect(telemetry.consoleErrors).toEqual([]);
});
