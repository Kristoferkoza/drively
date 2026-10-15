import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// A course still in practice has nothing to close: the certificate, the package
// and the closure wait behind one click, and each condition is listed once.
test("formalities fold the closure blocks while the learner is in practice", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/kursanci?etap=ACTIVE_PRACTICE");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/formalnosci`);

  const fold = page.getByRole("button", {
    name: /^Zaświadczenie i zamknięcie kursu/,
  });
  await expect(fold).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("button", { name: "Zakończ szkolenie", exact: true }),
  ).toHaveCount(0);

  await fold.click();

  await expect(fold).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Pakiet zakończenia kursu")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Zakończ szkolenie", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "Odbyte w całości zajęcia praktyczne" }),
  ).toHaveCount(1);

  expectNoPageErrors(telemetry);
});
