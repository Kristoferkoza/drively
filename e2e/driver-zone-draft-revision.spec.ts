import { expect, test } from "@playwright/test";

import { trackPageTelemetry } from "./helpers";

// L26-DZ-07: a moderator corrects a draft filed by the source watcher and does
// it from the panel. "Request changes" is the wrong verb for this author: an
// automation has no account and reads nothing, so without an in-place
// correction a good entry had to be rejected over one sentence.
//
// This one signs in inline rather than reusing a stored session: the queue is
// staff only, and the two roles globalSetup keeps are the school owner and a
// learner, neither of whom is staff.
const moderator = {
  email: "payments-staff@drively.com",
  password: "StrongPass123!",
};

// The spec toggles a suffix on whatever title the queue holds, so a second run
// against the same database is a real edit rather than a no-op the backend
// answers without changing anything. Matching a fixed pair of titles made the
// spec depend on a record an earlier run left behind.
const SUFFIX = " (poprawione)";

test("a moderator corrects an automated draft from the queue", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);

  await page.goto("/logowanie");
  await page.locator("input[type=email]").fill(moderator.email);
  await page.locator("input[type=password]").fill(moderator.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL((url) => !url.pathname.startsWith("/logowanie"), {
    timeout: 30000,
  });

  await page.goto("/strefa-kierowcy/moderacja/oczekujace");

  // The form belongs to the automated draft; a person's submission does not
  // get one, because there the right action is to ask the author.
  const revisionForm = () =>
    page.locator("form").filter({ hasText: "Popraw szkic" }).first();
  await expect(revisionForm()).toBeVisible();

  // Prefilled from the queue: a correction edits the text on screen rather than
  // asking the moderator to retype it from memory.
  const current = await revisionForm().getByLabel("Tytuł").inputValue();
  expect(current).not.toBe("");
  const next = current.endsWith(SUFFIX)
    ? current.slice(0, -SUFFIX.length)
    : current + SUFFIX;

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
