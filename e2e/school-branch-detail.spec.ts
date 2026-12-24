import { expect, test } from "@playwright/test";
import { signInAs } from "./auth-state";
import { hasHorizontalOverflow, trackPageTelemetry } from "./helpers";

// Browser QA for the branch detail screen (L26-AUD-03): a branch is worth its
// own page only once it shows what belongs to it, so the check is that the
// three resource blocks are there and that the team block agrees with the count
// the branch list already prints - the one place these two could quietly drift.

const BRANCHES_PATH = "/szkoly/warszawa-autowera/szkola/oddzialy";

async function signInAsOwner(page: import("@playwright/test").Page) {
  await signInAs(page, "owner");
}

test("branch list opens a detail with the team, the fleet and the lessons", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAsOwner(page);
  await page.goto(BRANCHES_PATH);

  // A branch that actually has people, so the cross-check below compares a
  // number rather than two empty states.
  const staffedBranch = page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ hasText: /Przypisani wyłącznie tutaj/ })
    .first();
  const countText = (
    await staffedBranch.getByText(/Przypisani wyłącznie tutaj/).innerText()
  ).trim();
  const expectedStaff = Number(countText.split(":").at(-1)?.trim());
  expect(expectedStaff).toBeGreaterThan(0);

  await staffedBranch.getByRole("link", { name: /szczegóły/i }).click();
  await page.waitForURL(/\/szkola\/oddzialy\/[0-9a-f-]{36}/);

  for (const label of ["Zespół", "Flota", "Nadchodzące jazdy"]) {
    await expect(page.getByRole("heading", { name: label })).toBeVisible();
  }

  // "Assigned here" must mean the same thing on both screens; the row count
  // excludes the header row.
  const staffTable = page.getByRole("table", { name: /Zespół oddziału/ });
  expect((await staffTable.getByRole("row").count()) - 1).toBe(expectedStaff);

  expect(await hasHorizontalOverflow(page)).toBe(false);
  const errors = telemetry.consoleErrors.filter(
    (entry) => !entry.includes("401"),
  );
  expect(errors, `Błędy konsoli:\n${errors.join("\n")}`).toEqual([]);
});

test("missing branch shows a not-found state, not an empty page", async ({
  page,
}) => {
  await signInAsOwner(page);
  await page.goto(`${BRANCHES_PATH}/00000000-0000-4000-8000-000000000000`);

  await expect(
    page.getByRole("heading", { name: "Nie znaleziono strony" }),
  ).toBeVisible();
});
