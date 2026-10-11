import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { PANEL_MUTATION_TIMEOUT, demoStudent, firstSchoolSlug } from "./helpers";

// PANEL-02, and the row's criterion word for word: after the office records a
// cash payment, the learner's own account shows an amount paid and an amount
// left, rather than "Brak płatności".
//
// Both halves in one test on purpose. The office writing and the learner
// reading are the same fact seen from two sides, and asserting either alone
// would pass while the other end stayed blind, which is exactly the state this
// row exists to end.
test("what the office records in cash, the learner reads in their account", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  // The learner by their address, because the roster sorts by surname and the
  // demo school carries close to a hundred of them.
  await page.goto(
    `/szkoly/${slug}/kursanci?szukaj=${encodeURIComponent(demoStudent.email)}`,
  );
  // By the uuid rather than by a link's label: the roster draws each learner
  // twice, once for the table and once for the card layout, and the labels
  // differ between the two.
  const card = await page
    .locator('a[href*="/kursanci/"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href") ?? "")
        .find((value) => /\/kursanci\/[0-9a-f-]{36}$/.test(value)),
    );
  expect(card, "seed demo nie ma kursanta pod adresem konta demo").toBeTruthy();
  // The instalment schedule lives on the formalities tab of the card, not on
  // its summary.
  await page.goto(`${card}/formalnosci`);

  // Small: every run adds one to the same demo course, and the schedule may not exceed its price.
  const amount = 10 + (Date.now() % 10);
  await page.getByRole("button", { name: "Dodaj ratę" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Kwota (zł)").fill(String(amount));
  // A segmented date field, not one input: day, month and year are three
  // spinbuttons, so typing an ISO string into it matches four elements and
  // fills none of them.
  await dialog
    .getByRole("spinbutton", { name: "dzień, Termin płatności" })
    .fill("01");
  await dialog
    .getByRole("spinbutton", { name: "miesiąc, Termin płatności" })
    .fill("10");
  await dialog
    .getByRole("spinbutton", { name: "rok, Termin płatności" })
    .fill("2026");
  await dialog.getByRole("button", { name: "Dodaj ratę" }).click();
  await expect(dialog).toBeHidden({ timeout: PANEL_MUTATION_TIMEOUT });

  // The money arrives in cash at the desk, so the office ticks it off by hand.
  await page
    .getByRole("button", { name: "Odnotuj wpłatę" })
    .first()
    .click();
  // Money, so it asks first and names the amount.
  const confirm = page.getByRole("alertdialog", { name: /Odnotować wpłatę/ });
  await expect(confirm).toContainText("zł");
  await confirm.getByRole("button", { name: "Odnotuj wpłatę" }).click();
  await expect(
    page.getByText("Wpłacono", { exact: false }).first(),
  ).toBeVisible();

  await signInAs(page, "student");
  await page.goto("/moje-kursy");
  const course = await page
    .locator('a[href^="/moje-kursy/"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href") ?? "")
        .find((value) => /\/moje-kursy\/[0-9a-f-]{36}$/.test(value)),
    );
  expect(course, "seed demo nie ma żadnego kursu kursanta").toBeTruthy();

  await page.goto(course!);
  // Three numbers where there used to be a status and a dash: what was agreed,
  // what the school has, what is left.
  // `exact` because each instalment row carries its own lowercase "wpłacono"
  // beside the amount, and the label above is a different thing.
  await expect(page.getByText("Uzgodniono", { exact: true })).toBeVisible();
  await expect(page.getByText("Wpłacono", { exact: true })).toBeVisible();
  await expect(page.getByText("Pozostało", { exact: true })).toBeVisible();
  await expect(page.getByText("Raty pokrywają", { exact: true })).toBeVisible();
});
