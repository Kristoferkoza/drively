import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { firstSchoolSlug } from "./helpers";

// FORM-03. A school carries hundreds of learners and the pickers that name one
// were a single scrolling column. The rule was already written in
// `SearchableSelectFormField`: a list somebody searches gets a search box, a
// handful of fixed options stays a plain select. This checks it is now applied
// where a person is picked, on the demo school's own roster rather than on
// three seeded rows.
//
// The learner picker searches an address as well as a name, because two people
// on one course can share a surname and differ by nothing else on the row.
test("the lesson window finds a learner by name and by address", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/lekcje/nadchodzace`);
  await page.getByRole("button", { name: "Zaplanuj jazdę" }).click();

  const dialog = page.getByRole("dialog").last();
  await dialog.getByLabel("Kursant lub saldo godzin", { exact: true }).click();

  const search = page.getByPlaceholder("Szukaj po nazwisku lub adresie");
  await expect(search).toBeVisible();

  // The point of the row: a list nobody can scroll through. Twenty is well
  // under what the demo school seeds and well over "three positions".
  const options = page.getByRole("option");
  expect(await options.count()).toBeGreaterThan(20);

  const firstLabel = await options.first().innerText();
  // „Kurs · Imie Nazwisko · kat. B · od 01.01.2026", so the surname is the
  // third word of the second segment.
  const surname = firstLabel.split("·")[1].trim().split(" ")[1];

  await search.fill(surname);
  await expect(options.first()).toBeVisible();
  const narrowed = await options.count();
  expect(narrowed).toBeLessThan(21);
  await expect(options.first()).toContainText(surname);

  // The address is never drawn on the row, so a match on it proves the hidden
  // search text rather than the label.
  await search.fill("@");
  expect(await options.count()).toBeGreaterThan(20);
});

// FORM-13. The sweep after the pickers: every select in the panel was read and
// this filter was the last one over a collection a school grows.
test("the outstanding documentation filter finds an instructor", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/lekcje/do-uzupelnienia`);
  // The label is visually hidden on this toolbar, so the control is named by it
  // rather than by the „Wszyscy instruktorzy" text it shows.
  await page.getByRole("combobox", { name: "Instruktor", exact: true }).click();

  const search = page.getByPlaceholder("Szukaj instruktora");
  await expect(search).toBeVisible();

  const options = page.getByRole("option");
  const before = await options.count();
  expect(before).toBeGreaterThan(1);

  const name = (await options.first().innerText()).split(" ")[0];
  await search.fill(name);
  await expect(options.first()).toContainText(name);
  expect(await options.count()).toBeLessThanOrEqual(before);
});

test("the theory attendance sheet narrows to the learner looked for", async ({
  page,
}) => {
  await signInAs(page, "owner");
  const slug = await firstSchoolSlug(page, "owner");

  await page.goto(`/szkoly/${slug}/kursanci/teoria`);
  // The link carries the topic of the class, which is seed data, so it is
  // matched on the part of its name that is not.
  await page
    .getByRole("link", { name: /otwórz listę obecności/i })
    .first()
    .click();
  await page.waitForURL("**/teoria/**");

  // A role locator skips what `display: none` takes out of the accessibility
  // tree, so it counts the rows on screen; the hidden status field of every
  // learner is counted separately and must not move.
  const statusFields = page.locator('input[name^="status:"]');
  const visibleRows = page
    .getByRole("listitem")
    .filter({ has: page.locator('input[name^="status:"]') });

  const before = await visibleRows.count();
  expect(before).toBeGreaterThan(3);
  expect(await statusFields.count()).toBe(before);

  const search = page.getByLabel("Szukaj kursanta");
  await expect(search).toBeVisible();

  const surname = (await visibleRows.first().innerText())
    .split("\n")[0]
    .trim()
    .split(" ")[1];
  await search.fill(surname);

  await expect(visibleRows).not.toHaveCount(before);
  const narrowed = await visibleRows.count();
  expect(narrowed).toBeGreaterThan(0);

  // Hidden, not unmounted: a mark made before the search still reaches the
  // submission, which a filter that removed the row would silently drop.
  expect(await statusFields.count()).toBe(before);
});
