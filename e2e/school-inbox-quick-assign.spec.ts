import { expect, test } from "@playwright/test";

import { demoOwner, trackPageTelemetry } from "./helpers";

// L26-OPS-03: a waiting student is a case the front desk can close from the
// inbox, in one click, without opening the student's card.
test("the inbox offers a one-click assignment for a waiting student", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(demoOwner.email);
  await page.locator("input[type=password]").fill(demoOwner.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/szkoly/warszawa-autowera/operacje/skrzynka");

  const waitingRow = page
    .getByText("Kursant czeka na instruktora")
    .first()
    .locator("xpath=ancestor::div[contains(@class,'rounded-md')][1]");

  await expect(waitingRow).toBeVisible();

  // Either the student named a preferred instructor (one-click assign) or they
  // did not, and then the row sends the decision to the card instead of
  // guessing who should teach them.
  const assignButton = waitingRow.getByRole("button", { name: /^Przypisz / });
  const pickLink = waitingRow.getByRole("link", {
    name: /Wybierz instruktora|Wybierz innego/,
  });
  await expect(assignButton.or(pickLink).first()).toBeVisible();

  // Slice 2/2: a course whose practice never started sends the office straight
  // into the planning dialog — scheduling is a date and a vehicle, not a click.
  const firstLessonRow = page
    .getByText('Kurs bez pierwszej jazdy')
    .first()
    .locator("xpath=ancestor::div[contains(@class,'rounded-md')][1]");
  if (await firstLessonRow.isVisible().catch(() => false)) {
    await expect(
      firstLessonRow.getByRole('link', { name: 'Zaplanuj pierwszą jazdę' }),
    ).toBeVisible();
  }

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
  expect(realFailures, realFailures.join("\n")).toEqual([]);
});
