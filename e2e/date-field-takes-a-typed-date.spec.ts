import { expect, test, type Locator } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * The shared date field could only be clicked through month by month, so a
 * lesson copied from paper or a WORD date meant a dozen arrow clicks. It takes
 * 15.07.2026 from the keyboard now and keeps the calendar behind its icon.
 * Nothing is saved: every dialog here is left without submitting.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

const expectDay = async (
  dialog: Locator,
  field: string,
  day: number,
  month: number,
  year: number,
) => {
  await expect(
    dialog.getByRole("spinbutton", { name: `dzień, ${field}` }),
  ).toHaveAttribute("aria-valuenow", String(day));
  await expect(
    dialog.getByRole("spinbutton", { name: `miesiąc, ${field}` }),
  ).toHaveAttribute("aria-valuenow", String(month));
  await expect(
    dialog.getByRole("spinbutton", { name: `rok, ${field}` }),
  ).toHaveAttribute("aria-valuenow", String(year));
};

test.beforeEach(async ({ page }) => {
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
});

test("a past lesson takes its date typed and from the calendar", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await page.goto(`${SCHOOL}/lekcje/nadchodzace`);
  await page
    .getByRole("button", { name: "Wpisz jazdę, która się odbyła" })
    .first()
    .click();
  const dialog = page.getByRole("dialog", { name: /Wpisz jazdę/ });

  await dialog.getByRole("spinbutton", { name: "dzień, Data" }).click();
  await page.keyboard.type("15072026");
  await expectDay(dialog, "Data", 15, 7, 2026);

  await dialog
    .getByRole("button", { name: "Data: wybierz z kalendarza" })
    .click();
  await page.locator('button[data-day="2026-07-01"]').click();
  await expectDay(dialog, "Data", 1, 7, 2026);

  expectNoPageErrors(telemetry);
});

test("an internal exam takes its date typed", async ({ page }) => {
  const telemetry = trackPageTelemetry(page);
  await page.goto(`${SCHOOL}/kursanci/egzaminy`);
  await page.getByRole("button", { name: "Dodaj egzamin" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Dodaj egzamin wewnętrzny" });

  await dialog
    .getByRole("spinbutton", { name: "dzień, Data egzaminu" })
    .click();
  await page.keyboard.type("15.07.2026");
  await expectDay(dialog, "Data egzaminu", 15, 7, 2026);

  expectNoPageErrors(telemetry);
});

test("an office task without its text names the field as its label does", async ({
  page,
}) => {
  await page.goto(`${SCHOOL}/operacje/zadania`);
  await page.getByRole("button", { name: "Dodaj zadanie" }).click();

  await expect(page.getByText("Napisz, co trzeba zrobić.")).toBeVisible();
});
