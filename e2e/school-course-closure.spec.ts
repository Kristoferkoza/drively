import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  expandCourseCompletion,
  expectNoPageErrors,
  trackPageTelemetry,
} from "./helpers";

// The seed's paperwork persona has not met the completion conditions, so
// completing is disabled with the blockers in view while interrupting stays open.
test("the closure card gates completion and names each outcome before closing", async ({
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
  await expandCourseCompletion(page);

  await expect(
    page.getByText("Zakończenie kursu", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("radio")).toHaveCount(0);
  // The 14-day report to the starosta after closure is repealed law.
  await expect(page.getByText(/^Zamknięcie kursu zapisuje/)).not.toContainText(
    "staroście",
  );

  await expect(
    page.getByRole("button", { name: "Zakończ szkolenie", exact: true }),
  ).toBeDisabled();
  // The conditions are listed once, in the certificate card; the closure points there.
  await expect(
    page.getByText(/^Zakończenie szkolenia czeka na przesłanki/),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Przerwij szkolenie", exact: true })
    .click();
  const interruptDialog = page.getByRole("alertdialog", {
    name: "Przerwać szkolenie?",
  });
  await expect(interruptDialog).toBeVisible();
  await expect(interruptDialog).toContainText("książce ewidencji");
  await expect(interruptDialog).not.toContainText("staroście");
  await page.getByRole("button", { name: "Anuluj" }).click();

  expectNoPageErrors(telemetry);
});
