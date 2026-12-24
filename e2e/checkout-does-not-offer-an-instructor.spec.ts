import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";

/*
 * The offer page carried an instructor picker fed by a model that was retired,
 * so the list arrived empty and the page told the buyer "Brak instruktorów dla
 * kategorii B" on a school whose staff teach exactly that category. The picker
 * is gone and the order summary says plainly that the school assigns one.
 *
 * The marketplace is off in the pilot, so this route answers 404 on the default
 * build and the spec skips rather than fails. The lane that exercises it is
 * `node scripts/claude/web-e2e.mjs --marketplace e2e/<this file>`, which
 * rebuilds with the flag on, because Next bakes the value into the bundle.
 */
test("the course checkout offers no instructor and claims none is missing", async ({
  page,
}) => {
  await signInAs(page, "student");

  const search = await page.goto("/wyszukiwarka/szkoly?kategoria=B");
  test.skip(
    (search?.status() ?? 404) === 404,
    "marketplace off in this build, run with --marketplace",
  );

  // Not `entityLinks`: these hrefs keep the category query string, which its
  // end-anchored pattern does not match.
  const schoolHref = await page
    .locator('a[href*="/wyszukiwarka/szkoly/"]')
    .first()
    .getAttribute("href");
  expect(schoolHref, "the search listed no school to open").toBeTruthy();
  await page.goto(schoolHref ?? "");

  // The price list offers the course as a card to pick, and only then enables
  // the button that opens it, so there is no href to read here.
  await page
    .getByRole("button", { name: /Kurs kategorii B/ })
    .first()
    .click();
  await page.getByText("Przejdź do szczegółów kursu").click();
  await page.waitForURL(/\/wyszukiwarka\/kursy\//);

  await expect(page.getByText(/Brak instruktorów/)).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Wybierz instruktora" }),
  ).toHaveCount(0);
});
