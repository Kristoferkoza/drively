import { expect, test } from "@playwright/test";

import { trackPageTelemetry } from "./helpers";

// L26-DZ-07: a moderator corrects a draft filed by the source watcher and does
// it from the panel. "Request changes" is the wrong verb for this author: an
// automation has no account and reads nothing, so without an in-place
// correction a good entry had to be rejected over one sentence.
const moderator = {
  email: "payments-staff@drively.com",
  password: "StrongPass123!",
};

// The spec flips the title between two values instead of writing a fixed one,
// so a second run against the same database is a real edit rather than a no-op
// the backend answers without changing anything.
const TITLES = [
  "QA: szkic z monitoringu zrodel",
  "QA: szkic po poprawce redaktora",
];

test("a moderator corrects an automated draft from the queue", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(moderator.email);
  await page.locator("input[type=password]").fill(moderator.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/strona-glowna");

  await page.goto("/strefa-kierowcy/moderacja/oczekujace");

  // The form belongs to the automated draft; a person's submission does not
  // get one, because there the right action is to ask the author.
  const revisionForm = () =>
    page.locator("form").filter({ hasText: "Popraw szkic" }).first();
  await expect(revisionForm()).toBeVisible();

  // Prefilled from the queue: a correction edits the text on screen rather than
  // asking the moderator to retype it from memory.
  const current = await revisionForm().getByLabel("Tytuł").inputValue();
  expect(TITLES).toContain(current);
  const next = TITLES.find((title) => title !== current)!;

  await revisionForm().getByLabel("Tytuł").fill(next);
  await revisionForm().getByLabel("Notatka do historii").fill("Poprawiony tytuł.");
  await revisionForm().getByRole("button", { name: "Zapisz poprawkę" }).click();

  // The saved value coming back through the revalidated queue, not a toast:
  // server actions do not return their result to the client in this
  // environment, so asserting the toast would be asserting the harness.
  await expect(revisionForm().getByLabel("Tytuł")).toHaveValue(next, {
    timeout: 15000,
  });

  await page.reload();
  await expect(revisionForm().getByLabel("Tytuł")).toHaveValue(next);

  const realFailures = telemetry.failedRequests.filter(
    (entry) => !entry.includes("ERR_ABORTED"),
  );
  expect(realFailures, realFailures.join("\n")).toEqual([]);
  expect(telemetry.consoleErrors, telemetry.consoleErrors.join("\n")).toEqual([]);
});
