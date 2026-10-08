import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  PANEL_MUTATION_TIMEOUT,
  demoStudent,
  firstSchoolSlug,
} from "./helpers";

// PANEL-04, and the row's criterion word for word: an action in the school
// panel produces access the learner can see.
//
// Both halves in one test, because either alone would pass while the other end
// stayed dark, which is the state this row exists to end.
test("what the office opens, the learner sees with its end date", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(
    `/szkoly/${slug}/kursanci?szukaj=${encodeURIComponent(demoStudent.email)}`,
  );
  const card = await page
    .locator('a[href*="/kursanci/"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href") ?? "")
        .find((value) => /\/kursanci\/[0-9a-f-]{36}$/.test(value)),
    );
  expect(card, "seed demo nie ma kursanta pod adresem konta demo").toBeTruthy();
  await page.goto(card!);

  // One school grant per learner, and the seed leaves an earlier run's in place.
  await expect(
    page.getByRole("button", { name: /dostęp do teorii/ }).first(),
  ).toBeVisible();
  const revoke = page.getByRole("button", { name: "Cofnij dostęp do teorii" });
  if (await revoke.isVisible()) {
    await revoke.click();
    await page.getByRole("button", { name: "Cofnij dostęp" }).click();
    await expect(revoke).toBeHidden({ timeout: PANEL_MUTATION_TIMEOUT });
  }

  const open = page.getByRole("button", { name: "Otwórz dostęp do teorii" });
  // An exception for a learner who paid the school directly: outlined like the
  // card's secondary actions, not filled like its main one.
  await expect(open).toContainClass("bg-surface");
  await open.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  // A segmented date field: day, month and year are three spinbuttons, so an
  // ISO string typed into it matches four elements and fills none.
  // Computed, not hardcoded: the grant has to be in the future and within the
  // year the backend allows, and a fixed date stops being both.
  const ends = new Date();
  ends.setMonth(ends.getMonth() + 3);
  await dialog
    .getByRole("spinbutton", { name: "dzień, Dostęp do dnia" })
    .fill(String(ends.getDate()));
  await dialog
    .getByRole("spinbutton", { name: "miesiąc, Dostęp do dnia" })
    .fill(String(ends.getMonth() + 1));
  await dialog
    .getByRole("spinbutton", { name: "rok, Dostęp do dnia" })
    .fill(String(ends.getFullYear()));
  await dialog.getByLabel("Powód").fill("Kurs opłacony gotówką w biurze");
  await dialog.getByRole("button", { name: "Otwórz dostęp" }).click();

  // The budget is the stack's, not Playwright's: three workers share one local
  // backend and this round trip takes four times as long as it does alone. It
  // always answers, so a dialog still open past this is a defect, not traffic.
  await expect(dialog).toBeHidden({ timeout: PANEL_MUTATION_TIMEOUT });

  await signInAs(page, "student");
  await page.goto("/teoria");
  // The end date is the point of a temporary grant, so the learner's card has
  // to name it rather than call the access a subscription.
  await expect(page.getByText("Pełny dostęp do teorii aktywny")).toBeVisible();
  await expect(page.getByText(/Dostęp trwa do/)).toBeVisible();
});
