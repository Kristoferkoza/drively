import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-DOC-08: the training register the school keeps under § 6, completed under
// § 17 once a course is closed.
test("the training register lists trainees with the columns the regulation asks for", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/operacje/ksiazka-ewidencji");

  await expect(
    page.getByRole("heading", { name: "Książka ewidencji osób szkolonych" }),
  ).toBeVisible();

  const table = page.getByRole("table");
  await expect(table).toBeVisible();
  for (const column of [
    "Lp.",
    "Osoba szkolona",
    "Data urodzenia",
    "Numer PKK",
    "Zakres szkolenia",
    "Instruktor",
    "Godziny",
    "Zakończenie",
  ]) {
    await expect(
      table.getByRole("columnheader", { name: column, exact: true }),
    ).toBeVisible();
  }

  // The register is a document, so it has to survive being printed.
  await page.emulateMedia({ media: "print" });
  await expect(table).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
