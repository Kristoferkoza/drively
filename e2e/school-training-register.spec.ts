import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-DOC-08: the training register the school keeps under § 6, completed under
// § 17 once a course is closed.
test("the training register lists trainees with the columns the regulation asks for", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/operacje/ksiazka-ewidencji");

  await expect(
    page.getByRole("heading", { name: "Książka ewidencji osób szkolonych" }),
  ).toBeVisible();

  // One table per year: the numbering restarts every year, so the page groups
  // the entries rather than running one list across year boundaries.
  const table = page.getByRole("table").first();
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

  expectNoPageErrors(telemetry);
});

test("the register says when an entry is made and finds one person by name", async ({
  page,
}) => {
  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/operacje/ksiazka-ewidencji");

  await expect(
    page.getByText(/Wpis powstaje, gdy zapisujesz kursanta na kurs/),
  ).toBeVisible();

  const names = page.locator("tbody tr:visible td:nth-child(2)");
  const before = await names.count();
  await page.getByLabel("Szukaj osoby").fill("mazur");
  await expect(page).toHaveURL(/szukaj=mazur/);
  // The page re-renders on the server; wait until the list is the narrowed one.
  await expect
    .poll(async () => {
      const shown = await names.allTextContents();
      return (
        shown.length > 0 &&
        shown.every((name) => name.toLowerCase().includes("mazur"))
      );
    })
    .toBe(true);
  expect(await names.count()).toBeLessThan(before);
});
