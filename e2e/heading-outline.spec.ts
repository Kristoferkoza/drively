import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  collectOutline,
  expectSoundOutline,
  renderOutline,
  settledOutline,
} from "./heading-outline";
import { demoStudent, signInWithCredentials } from "./helpers";

// QA-09: three screens from the audit that each broke the outline in their own
// way: a table caption at phone width (the card layout used to promote it to an
// h2 the desktop table never had), the relations tab of the profile (h3 cards
// straight under the page h1) and the consent gate (a card title with no h1
// above it). The outline of every other reviewed route is asserted by
// `a11y-critical-routes.spec.ts`, which shares the collector in
// `./heading-outline`.

test("a table keeps the same outline on a phone as on a desktop", async ({
  page,
}) => {
  await signInAs(page, "owner");
  await page.goto("/szkoly/warszawa-autowera/kursanci");
  const desktop = await settledOutline(page, "/kursanci at 1280px");
  await page.setViewportSize({ width: 390, height: 844 });
  const phone = await settledOutline(page, "/kursanci at 390px");
  expect(
    renderOutline(phone),
    "the card layout must not add or drop headings",
  ).toBe(renderOutline(desktop));
});

test("the relations tab keeps a sound outline on both tabs", async ({
  page,
}) => {
  await signInAs(page, "student");
  await page.goto("/profil/powiazania");
  await settledOutline(page, "/profil/powiazania (default tab)");
  await page.getByRole("tab", { name: "Instruktor" }).click();
  expectSoundOutline(
    await collectOutline(page),
    "/profil/powiazania (instructor tab)",
  );
  await page.getByRole("tab", { name: "Kursant" }).click();
  expectSoundOutline(
    await collectOutline(page),
    "/profil/powiazania (student tab)",
  );
});

test("the consent gate has its title as the only h1", async ({ page }) => {
  // The seed's reconsent account accepted the previous privacy policy, so the
  // gate has a question for it; the saved sessions of the three demo roles owe
  // nothing and would be redirected straight past it.
  await page.context().clearCookies();
  await signInWithCredentials(page, {
    email: "reconsent@drively.com",
    password: demoStudent.password,
  });
  // Accepting the gate once makes the account current, so after a QA click on
  // "Akceptuję" this lands on the home page instead: the fixture is consumed
  // until the next `seed_demo_data`.
  await page
    .waitForURL((url) => url.pathname === "/zgody", { timeout: 15000 })
    .catch(() => {
      throw new Error(
        `reconsent@drively.com was not sent to /zgody (landed on ${page.url()}): the account owes no acceptance any more, reseed the demo data before rerunning`,
      );
    });
  const outline = await settledOutline(page, "/zgody");
  expect(outline[0]?.text, "the card title opens the outline").toContain(
    "Zmieniliśmy",
  );
});
