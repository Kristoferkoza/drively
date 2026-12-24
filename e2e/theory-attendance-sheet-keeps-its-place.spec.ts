import { expect, test, type Page } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  PANEL_MUTATION_TIMEOUT,
  expectNoPageErrors,
  trackPageTelemetry,
} from "./helpers";

/*
 * On a sheet of about ninety learners the only "Zapisz obecność" sat under the
 * last row, nothing said how many were marked, every untouched row showed a
 * filled "Nie dotyczy", "Zaznacz wszystkich" also marked rows a search hid, and
 * saving an empty sheet answered with a success that recorded nobody. The class
 * is new, and nothing on its sheet is saved here.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

async function openFreshSheet(page: Page) {
  await page.goto(`${SCHOOL}/kursanci/teoria`);
  const topic = `Lista e2e ${Date.now()}`;
  await page.getByRole("button", { name: "Zaplanuj zajęcia" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Temat zajęć").fill(topic);
  await dialog.getByLabel("Miejsce zajęć").fill("Sala e2e");
  await dialog.getByRole("group", { name: "Dzień zajęć" }).click();
  await page.keyboard.type("16092026");
  await dialog.getByLabel("Godzina rozpoczęcia").fill("17:00");
  await dialog.getByLabel("Godzina zakończenia").fill("19:00");
  await dialog.getByRole("button", { name: "Zaplanuj zajęcia" }).click();
  await page.reload();
  await page
    .getByRole("link", { name: new RegExp(topic) })
    .click({ timeout: PANEL_MUTATION_TIMEOUT });
  await page.waitForURL(/\/kursanci\/teoria\/[0-9a-f-]{36}/);
}

test("the attendance sheet keeps its count and its save in reach and says what it did", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 1440, height: 900 });
  await openFreshSheet(page);

  const counter = page.getByText(/^Zaznaczono \d+ z \d+$/);
  const save = page.getByRole("button", { name: "Zapisz obecność" });
  await expect(counter).toHaveText(/^Zaznaczono 0 z \d+$/);
  await expect(counter).toBeInViewport();
  await expect(save).toBeInViewport();

  // An untouched row reads as no entry yet, not as a chosen answer.
  const firstRow = page.getByRole("radiogroup").first();
  await expect(
    firstRow.getByRole("radio", { name: "Bez wpisu" }),
  ).toHaveAttribute("aria-checked", "true");

  await save.click();
  await expect(
    page.getByText("Nic nie zapisano: nikt na liście nie ma jeszcze wpisu."),
  ).toBeVisible();

  // A bulk mark under a search changes the rows on screen only.
  const firstName =
    (await firstRow.getAttribute("aria-label"))?.replace("Obecność: ", "") ??
    "";
  await page.getByLabel("Szukaj kursanta").fill(firstName);
  await page
    .getByRole("button", { name: "Zaznacz widocznych jako obecnych" })
    .click();
  const total = Number((await counter.textContent())?.match(/z (\d+)$/)?.[1]);
  const marked = Number(
    (await counter.textContent())?.match(/^Zaznaczono (\d+)/)?.[1],
  );
  expect(marked).toBeGreaterThan(0);
  expect(marked).toBeLessThan(total);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(counter).toBeInViewport();
  await expect(save).toBeInViewport();

  expectNoPageErrors(telemetry);
});
