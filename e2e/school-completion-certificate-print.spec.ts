import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

// L26-DOC-07 slice 2/2: art. 27 allows electronic course records except the
// certificate, so the printed sheet is the only form the law recognises. The
// demo seed issues one for the student who meets every statutory condition.
test("an issued certificate opens as a printable document", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/kursanci?szukaj=Zdany");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/formalnosci`);

  await page.getByRole("link", { name: "Otwórz wydruk zaświadczenia" }).click();
  await page.waitForURL("**/zaswiadczenie");

  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Zaświadczenie o ukończeniu szkolenia",
    }),
  ).toBeVisible();
  await expect(page.getByText("art. 27 ust. 4-5")).toBeVisible();
  // L26-DOC-09: the sheet names the template version it came from, so two
  // certificates printed months apart can be told apart without comparing prose.
  await expect(page.getByText(/układ roboczy/)).toBeVisible();
  await expect(page.getByText(/wersja szablonu \d+/)).toBeVisible();
  await expect(
    page.getByText("Podpis kierownika ośrodka szkolenia kierowców"),
  ).toBeVisible();

  // Chrome disappears in print so the sheet carries only the document.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: /Drukuj/ })).toBeHidden();
  await expect(page.getByText("art. 27 ust. 4-5")).toBeVisible();
  await page.emulateMedia({ media: "screen" });

  expectNoPageErrors(telemetry);
});

// QA-DESIGN-024: a course with no issued certificate used to answer with the
// generic "page not found" screen, claiming the address itself was wrong and
// dropping the office out of the school panel. The demo seed never issues a
// certificate for this student (only for the "Zdany" course above), so the
// route is unreachable except by a saved link or a typed address, which is
// exactly the path this regression test exercises.
test("a course without an issued certificate names the reason instead of claiming the address is wrong", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);

  await signInAs(page, "owner");

  await page.goto("/szkoly/warszawa-autowera/kursanci?szukaj=Gotowy");
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");

  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/formalnosci`);
  await expect(
    page.getByRole("link", { name: "Otwórz wydruk zaświadczenia" }),
  ).toHaveCount(0);

  await page.goto(`${coursePath}/zaswiadczenie`);

  await expect(
    page.getByText("Zaświadczenie dla tego kursu nie zostało jeszcze wydane."),
  ).toBeVisible();
  await expect(page.getByText("Wygląda na to, że ten adres")).toHaveCount(0);
  const backLink = page.getByRole("link", { name: "Wróć do kursanta" });
  await expect(backLink).toBeVisible();
  await backLink.click();
  // Every course printout is opened from the formalities tab, so it returns there.
  await page.waitForURL(coursePath + "/formalnosci");

  expectNoPageErrors(telemetry);
});
