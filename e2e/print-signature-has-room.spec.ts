import { expect, test, type Locator, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The certificate printed its signature line right under the manager's typed
 * name, and the exam sheet printed "brak podpisu" above a short dotted line:
 * no room for a pen or a stamp, and a screen state on paper.
 */
const SCHOOL = "/szkoly/warszawa-autowera";
// 3 cm in CSS pixels, which print emulation lays out at 96 per inch.
const THREE_CM = (3 / 2.54) * 96;

/** Free space between whatever stands above a signature line and the line. */
const roomAboveLine = (caption: Locator) =>
  caption.evaluate((node) => {
    const line = node.parentElement!;
    const block = line.parentElement!;
    const above = [...block.children]
      .slice(0, [...block.children].indexOf(line))
      .filter(
        (child) =>
          child.getBoundingClientRect().height > 0 && child.textContent?.trim(),
      );
    const top = above.length
      ? above[above.length - 1].getBoundingClientRect().bottom
      : block.getBoundingClientRect().top;
    return line.getBoundingClientRect().top - top;
  });

const expectRoomToSign = async (page: Page, captions: string[]) => {
  await page.emulateMedia({ media: "print" });
  for (const caption of captions) {
    const room = await roomAboveLine(page.getByText(caption, { exact: true }));
    expect(room, `room above "${caption}"`).toBeGreaterThanOrEqual(
      THREE_CM - 0.5,
    );
  }
};

test("the certificate leaves room for the stamp and the manager's signature", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");

  await page.goto(`${SCHOOL}/kursanci?szukaj=Zdany`);
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");
  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/zaswiadczenie`);
  await expect(page.getByText(/wersja szablonu 2/)).toBeVisible();

  await expectRoomToSign(page, [
    "Pieczęć ośrodka szkolenia kierowców",
    "Podpis kierownika ośrodka szkolenia kierowców",
  ]);

  expectNoPageErrors(telemetry);
});

test("the exam sheet leaves room to sign and keeps the missing e-signature off paper", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");

  await page.goto(`${SCHOOL}/kursanci/egzaminy`);
  await page.getByRole("link", { name: "Arkusz", exact: true }).first().click();
  await page.waitForURL("**/egzamin/**");

  // The demo seed signs no sheet electronically.
  const missing = page.getByText("Brak podpisu elektronicznego");
  await expect(missing.first()).toBeVisible();

  await expectRoomToSign(page, ["Podpis egzaminatora"]);
  // The sheet carries only the examiner's signature.
  await expect(page.getByText("Podpis osoby szkolonej")).toHaveCount(0);
  await expect(missing.first()).toBeHidden();

  expectNoPageErrors(telemetry);
});
