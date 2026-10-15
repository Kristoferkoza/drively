import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { PANEL_MUTATION_TIMEOUT, firstSchoolSlug } from "./helpers";

// PANEL-03, the panel half. A learner the school entered has no way in until
// somebody sends them one, so the offer to send it has to be on the card and
// has to work.
//
// The rest of the chain, from the link to a signed-in account, is proved by
// `tests/schools/test_student_invitation.py`: the link only exists in the API
// response and the panel deliberately never shows it, so a browser cannot
// follow it without the school reading somebody else's mail.
test("a learner the school just entered is offered a way into their account", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  // A learner entered a moment ago is the only one this can be tested on: the
  // offer disappears for anybody who has used their account, which is the
  // whole point of it.
  const email = `zaproszona.${Date.now()}@example.com`;
  await page.goto(`/szkoly/${slug}/kursanci`);
  await page.getByRole("button", { name: "Zapisz kursanta" }).click();

  // Named: the date field opens a popover, which is a dialog too.
  const dialog = page.getByRole("dialog", { name: "Zapisz kursanta na kurs" });
  await dialog.getByLabel("Adres e-mail kursanta").fill(email);
  await dialog.getByLabel("Imię").fill("Zofia");
  await dialog.getByLabel("Nazwisko").fill("Zaproszona");
  await dialog.getByLabel("Uzgodniona cena (zł)").fill("3000");
  await dialog.getByLabel("Kurs z cennika").click();
  await page.getByRole("option").first().click();
  await dialog.getByRole("button", { name: "Zapisz kursanta" }).click();
  await expect(dialog).toBeHidden({ timeout: PANEL_MUTATION_TIMEOUT });

  await page.goto(
    `/szkoly/${slug}/kursanci?szukaj=${encodeURIComponent(email)}`,
  );

  // The search can still be showing the whole roster for a moment after the
  // address bar changes, and a card read then belongs to somebody else: to a
  // learner who has used their account, whose card offers no invitation at all.
  // One row means the filter has landed, because the address is unique to this
  // run.
  // Counted as distinct addresses: a row links to the same card more than once.
  const learnerCards = async () => [
    ...new Set(
      await page
        .locator('a[href*="/kursanci/"]')
        .evaluateAll((links) =>
          links
            .map((link) => link.getAttribute("href") ?? "")
            .filter((value) => /\/kursanci\/[0-9a-f-]{36}$/.test(value)),
        ),
    ),
  ];
  await expect
    .poll(async () => (await learnerCards()).length, {
      message: "zapisana kursantka nie pojawiła się na liście",
      timeout: 15000,
    })
    .toBe(1);
  const [card] = await learnerCards();

  await page.goto(card!);
  const invite = page.getByRole("button", {
    name: "Wyślij zaproszenie do konta",
  });
  await expect(invite).toBeVisible();

  await invite.click();
  // Sending a real message to a real person is confirmed now, so the click
  // opens the dialog and the send lives behind it. Scoped to the dialog because
  // the trigger's name contains the confirm button's name.
  const confirmation = page.getByRole("alertdialog");
  await expect(confirmation).toBeVisible();
  await confirmation
    .getByRole("button", { name: "Wyślij zaproszenie", exact: true })
    .click();
  // Same round trip as the theory dialog, same budget: the toast arrives when
  // the action answers, and under three workers that is well past the default.
  await expect(page.getByText("Zaproszenie zostało wysłane.")).toBeVisible({
    timeout: PANEL_MUTATION_TIMEOUT,
  });
  await expect(page.getByText(/Link działa przez \d+/)).toBeVisible();
});
