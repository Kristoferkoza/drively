import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-DZ-04 slice 1/3: the driver zone guides are readable without an account.
// Owner's ruling of 2026-08-01 (decision A3). Every one of these used to sit
// under `(dashboard)`, which redirects a guest to /logowanie, so the content
// meant to bring people in was visible only to people who had already arrived.
//
// The URLs did not change: the route groups are invisible in the address, so a
// page that moved from `(dashboard)` to `(public)` keeps its link.
const GUIDES = [
  { path: "/strefa-kierowcy/droga-do-prawa-jazdy", heading: "Droga do prawa jazdy" },
  { path: "/strefa-kierowcy/formalnosci", heading: "Formalności" },
  { path: "/strefa-kierowcy/egzamin", heading: "Egzamin" },
  { path: "/strefa-kierowcy/po-zdaniu", heading: "Po zdaniu" },
];

for (const guide of GUIDES) {
  test(`a guest reads ${guide.path} in full`, async ({ page }) => {
    const telemetry = trackPageTelemetry(page);

    const response = await page.goto(guide.path);

    expect(response?.status()).toBe(200);
    // Not the login page wearing the right URL.
    expect(page.url()).toContain(guide.path);
    await expect(page.getByRole("heading", { level: 1, name: guide.heading })).toBeVisible();

    // Saving and marking as done belong to somebody with an account. A button
    // whose only possible answer is "sign in first" is a wall with a label.
    await expect(page.getByRole("button", { name: /^Zapisz$|^Zapisano$/ })).toHaveCount(0);

    expectNoPageErrors(telemetry);
  });
}

// L26-DZ-04 slices 2/3 and 3/3: the two archives, listing and article.
const ARCHIVES = [
  { path: "/strefa-kierowcy/aktualnosci", label: "aktualności" },
  { path: "/strefa-kierowcy/materialy", label: "materiały" },
];

for (const archive of ARCHIVES) {
  test(`a guest reads the ${archive.label} listing and one article in full`, async ({
    page,
  }) => {
    const telemetry = trackPageTelemetry(page);

    const listing = await page.goto(archive.path);

    expect(listing?.status()).toBe(200);
    expect(page.url()).toContain(archive.path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // Subscribing, submitting and saving all attach to an account, so none of
    // them has any business on a page nobody is signed in to.
    await expect(page.getByRole("link", { name: "Powiadomienia" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^Zapisz$|^Zapisano$/ })).toHaveCount(0);

    await page.getByRole("link", { name: "Czytaj więcej" }).first().click();
    await page.waitForURL(new RegExp(`${archive.path}/[0-9a-f-]+`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Reporting content belongs to somebody who can be written back to.
    await expect(page.getByRole("button", { name: /Zgłoś/ })).toHaveCount(0);

    expectNoPageErrors(telemetry);
  });
}

test("the personalised half of the driver zone still asks for a login", async ({ page }) => {
  for (const path of [
    "/strefa-kierowcy/aktualnosci/powiadomienia",
    "/strefa-kierowcy/materialy/zapisane",
    "/strefa-kierowcy/materialy/przerobione",
    "/strefa-kierowcy/moderacja/oczekujace",
  ]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/logowanie/);
  }
});

// The other half of the cut: the plan is public, the position in it is not, and
// a signed-in reader must not lose it (L26-DZ-04 slice 3/3).
test("a signed-in reader still sees their own position in the plan", async ({ page }) => {
  await signInAs(page, "student");

  await page.goto("/strefa-kierowcy/droga-do-prawa-jazdy");

  await expect(page.getByRole("heading", { name: "Co zrobić teraz?" })).toBeVisible();
});

// QA-DESIGN-050: the catalogue and article pages fetched through the
// cookie-less public client, so a signed-in reader's own save/complete state
// never reached the button, even right after clicking it and reloading.
test("a signed-in reader's saved material survives a reload on the catalogue and the article", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.goto("/strefa-kierowcy/materialy");

  const findFirstUnsavedCard = () =>
    page
      .locator('[data-slot="card"]')
      .filter({ has: page.getByRole("button", { name: "Zapisz materiał na później" }) })
      .first();

  const articleHref = await findFirstUnsavedCard()
    .getByRole("link", { name: "Czytaj więcej" })
    .getAttribute("href");
  expect(articleHref).toBeTruthy();

  // Identified by its stable href from here on, not by a button label that
  // is about to change: that is exactly the state this bug lost on reload.
  const card = page.locator('[data-slot="card"]').filter({
    has: page.locator(`a[href="${articleHref}"]`),
  });

  await card
    .getByRole("button", { name: "Zapisz materiał na później" })
    .click();
  await expect(
    card.getByRole("button", { name: "Usuń materiał z Mojej listy" }),
  ).toBeVisible();

  await page.reload();
  await expect(
    card.getByRole("button", { name: "Usuń materiał z Mojej listy" }),
  ).toBeVisible();

  await page.goto(articleHref!);
  await expect(
    page.getByRole("button", { name: "Usuń materiał z Mojej listy" }),
  ).toBeVisible();

  // Leave the account as found: unsave the material.
  await page
    .getByRole("button", { name: "Usuń materiał z Mojej listy" })
    .click();
  await expect(
    page.getByRole("button", { name: "Zapisz materiał na później" }),
  ).toBeVisible();
});

// L26-DZ-05 slice 1/2: every step of the journey that has instructions answers
// the same three questions, and a guest reads them without an account.
const STEP_GUIDES = [
  { slug: "wybor-kategorii", heading: "Wybór kategorii i celu kursu" },
  { slug: "pkk-i-badania", heading: "PKK i badanie lekarskie" },
  { slug: "wybor-szkoly", heading: "Wybór szkoły jazdy" },
  { slug: "teoria", heading: "Teoria i egzamin teoretyczny" },
  { slug: "jazdy", heading: "Jazdy z instruktorem" },
  { slug: "egzamin-panstwowy", heading: "Egzamin państwowy w WORD" },
  { slug: "odbior-i-okres-probny", heading: "Odbiór dokumentu i okres próbny" },
];

for (const guide of STEP_GUIDES) {
  test(`a guest reads the instructions for ${guide.slug}`, async ({ page }) => {
    const telemetry = trackPageTelemetry(page);

    const response = await page.goto(`/strefa-kierowcy/droga-do-prawa-jazdy/${guide.slug}`);

    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: guide.heading })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Co teraz" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Czego potrzebujesz" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Co dalej" })).toBeVisible();

    expectNoPageErrors(telemetry);
  });
}

test("the plan links to the instructions for a step", async ({ page }) => {
  await page.goto("/strefa-kierowcy/droga-do-prawa-jazdy");

  await page.getByRole("link", { name: "Instrukcja krok po kroku" }).first().click();

  await page.waitForURL(/\/strefa-kierowcy\/droga-do-prawa-jazdy\/[a-z-]+/);
  await expect(page.getByRole("heading", { name: "Co teraz" })).toBeVisible();
});

// The row's criterion in one walk: from the first step to the last, every card
// on the plan offers instructions and none of them dead-ends (L26-DZ-05).
test("walking the whole plan finds instructions on every step", async ({ page }) => {
  await page.goto("/strefa-kierowcy/droga-do-prawa-jazdy");

  const guideLinks = page.getByRole("link", { name: "Instrukcja krok po kroku" });
  const linkCount = await guideLinks.count();
  expect(linkCount).toBe(7);

  const targets = await guideLinks.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href") ?? ""),
  );
  expect(new Set(targets).size).toBe(7);

  for (const target of targets) {
    const response = await page.goto(target);
    expect(response?.status(), `${target} nie odpowiada 200`).toBe(200);
    await expect(page.getByRole("heading", { name: "Co teraz" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Czego potrzebujesz" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Co dalej" })).toBeVisible();
  }
});
