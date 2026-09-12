import { expect, test } from "@playwright/test";

import { demoStudent, signInWithCredentials } from "./helpers";

/*
 * An account owing an acceptance reaches the consent screen from anywhere.
 *
 * Two gates answer the same question and they used to disagree. The dashboard
 * layout redirects, but every panel page also reads its own data, and the
 * backend refuses that read with `terms_not_accepted`. In the App Router a
 * layout and its page render in parallel, so whichever answered first decided
 * what the reader saw: once the consent screen, once a render error.
 *
 * The addresses below are picked to cover the three shapes of panel page: one
 * that reads through the shared navigation state, one that reads a list, and
 * one that reads a profile.
 */

const PANEL_ADDRESSES = [
  "/strona-glowna",
  "/moje-kursy",
  "/profil/dane",
  "/powiadomienia",
];

test("every panel address sends an account owing an acceptance to the consent screen", async ({
  page,
}) => {
  // The saved sessions of the three demo roles owe nothing and would walk
  // straight past the gate, so this one signs in for itself.
  await page.context().clearCookies();
  await signInWithCredentials(page, {
    email: "reconsent@drively.com",
    password: demoStudent.password,
  });

  for (const path of PANEL_ADDRESSES) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    await page
      .waitForLoadState("networkidle", { timeout: 5000 })
      .catch(() => {});

    // Accepting the gate once makes the account current, so after a QA click
    // on "Akceptuję" this lands on the home page instead: the fixture is
    // consumed until the next `seed_demo_data`.
    expect(
      new URL(page.url()).pathname,
      `${path} did not send the account to the consent screen; if it landed on the panel, the account owes no acceptance any more and the demo data needs reseeding`,
    ).toBe("/zgody");

    // The error boundary renders a heading of its own, and that is exactly
    // what the race used to produce here. The card names the document that
    // moved, so the opening word is the stable part.
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Zmieniliśmy",
    );
  }
});
