import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// FORM-15. The sweep behind the `useDialogFormReset` fix. One window in the
// panel reset its form after every render and was impossible to fill in; the
// sweep read every `form.reset` and `form.setValue` reachable from an effect in
// `apps/web/src` and found no second instance. A reading proves nothing about
// the running product, so this walks the panel's form windows and types into
// each one.
//
// Typing is the whole test. Each keystroke re-renders the dialog, which is what
// made the original defect visible, so a field that still holds the string at
// the end survived exactly the renders that used to clear it. Nothing here
// submits: these windows create courses, learners, lessons and vehicles, and a
// suite that files paperwork on every run is worse than the defect it guards.
//
// The backdated lesson window has its own spec
// (`backdated-lesson-dialog-keeps-what-you-type.spec.ts`) because it is the one
// caller that deliberately does not memoise its defaults.
const TYPED = "Tekst ktory ma zostac";

async function keepsWhatYouType(page: Page, fieldLabel: string) {
  const dialog = page.getByRole("dialog").last();
  await expect(dialog).toBeVisible();

  const field = dialog.getByLabel(fieldLabel, { exact: true });
  await field.pressSequentially(TYPED);

  await expect(field).toHaveValue(TYPED);
}

async function openPanel(page: Page, route: string) {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");
  await page.goto(`/szkoly/${slug}/${route}`);
}

// Every window the panel opens from a button on the page itself.
const PAGE_LEVEL_DIALOGS = [
  { route: "finanse/cennik", trigger: "Nowa oferta", field: "Nazwa oferty" },
  { route: "finanse/uslugi", trigger: "Nowa usługa", field: "Nazwa usługi" },
  { route: "kursanci", trigger: "Zapisz kursanta", field: "Imię" },
  {
    route: "kursanci/egzaminy",
    trigger: "Dodaj egzamin",
    field: "Zakres egzaminu",
  },
  {
    route: "kursanci/teoria",
    trigger: "Zaplanuj zajęcia",
    field: "Temat zajęć",
  },
  {
    route: "lekcje/nadchodzace",
    trigger: "Zaplanuj jazdę",
    field: "Lokalizacja startu",
  },
  { route: "pojazdy", trigger: "Dodaj pojazd", field: "Marka" },
];

for (const dialog of PAGE_LEVEL_DIALOGS) {
  test(`the ${dialog.trigger} dialog keeps what the office types`, async ({
    page,
  }) => {
    await openPanel(page, dialog.route);
    await page.getByRole("button", { name: dialog.trigger }).click();

    await keepsWhatYouType(page, dialog.field);
  });
}

test("the dialogs on a learner's card keep what the office types", async ({
  page,
}) => {
  await openPanel(page, "kursanci");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  // The label depends on whether the learner already has theory access, and
  // this dialog sits above the tab navigation, so it is reachable from any tab.
  await page.getByRole("button", { name: /dostęp do teorii/i }).click();
  await keepsWhatYouType(page, "Powód");
  await page.keyboard.press("Escape");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/formalnosci`);

  // The instalment editor next to it („Popraw ratę") is the same form with
  // different defaults, and the demo learners carry no unpaid instalment to
  // open it from, so this one stands for both.
  await page.getByRole("button", { name: "Dodaj ratę" }).click();
  await keepsWhatYouType(page, "Opis (opcjonalnie)");
});

test("the announcement edit dialog keeps what the office types", async ({
  page,
}) => {
  await openPanel(page, "szkola/ogloszenia");

  // The list item carries the announcement's own title, which is seed data, so
  // it is reached by its shape: it is the only button wrapping a heading.
  await page
    .getByRole("button")
    .filter({ has: page.getByRole("heading", { level: 3 }) })
    .first()
    .click();
  await page.getByRole("button", { name: "Edytuj" }).click();

  await keepsWhatYouType(page, "Tytuł");
});
