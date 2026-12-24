import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * Opened from a general list, the scheduling and exam dialogs filled the first
 * learner, instructor and vehicle of their lists, and a hurried save kept them.
 * Now only context fills a field. Every submit here fails validation on the
 * page, so nothing is saved.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

test("scheduling from the lessons overview starts empty and says what is missing", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/lekcje`);

  await page.getByRole("button", { name: "Zaplanuj jazdę" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Zaplanuj jazdę" });
  await expect(
    dialog.getByRole("combobox", { name: "Kursant lub saldo godzin" }),
  ).not.toContainText("Kurs ·");
  await expect(
    dialog.getByRole("combobox", { name: "Instruktor" }),
  ).toContainText("Wybierz instruktora");
  await expect(dialog.getByRole("combobox", { name: "Pojazd" })).toContainText(
    "Wybierz pojazd",
  );

  await dialog.getByRole("button", { name: "Zaplanuj", exact: true }).click();
  await expect(
    dialog.getByText("Wybierz kursanta albo saldo godzin."),
  ).toBeVisible();
  await expect(dialog.getByText("Wybierz instruktora.")).toBeVisible();
  await expect(dialog.getByText("Wybierz pojazd.")).toBeVisible();

  expectNoPageErrors(telemetry);
});

test("an exam from the exams list waits for the learner and asks for one", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/kursanci/egzaminy`);

  await page.getByRole("button", { name: "Dodaj egzamin" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Dodaj egzamin wewnętrzny" });
  await expect(dialog.getByRole("combobox", { name: "Kursant" })).toContainText(
    "Wybierz kursanta",
  );

  await dialog.getByRole("button", { name: "Dodaj egzamin" }).click();
  await expect(dialog.getByText("Wybierz kursanta.")).toBeVisible();

  expectNoPageErrors(telemetry);
});

test("scheduling from a learner card fills that learner's course", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${SCHOOL}/kursanci`);
  await page.getByRole("link", { name: "Szczegóły" }).first().click();
  await page.waitForURL("**/kursanci/**");
  const coursePath = new URL(page.url()).pathname.replace(
    /\/(podsumowanie|instruktor|lekcje|formalnosci|historia)$/,
    "",
  );
  await page.goto(`${coursePath}/lekcje`);

  const learner = (
    await page.getByRole("heading", { level: 1 }).first().textContent()
  )?.trim();
  await page.getByRole("button", { name: "Zaplanuj jazdę" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Zaplanuj jazdę" });
  await expect(
    dialog.getByRole("combobox", { name: "Kursant lub saldo godzin" }),
  ).toContainText(`Kurs · ${learner}`);

  expectNoPageErrors(telemetry);
});
