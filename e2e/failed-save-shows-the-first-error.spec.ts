import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import { expectNoPageErrors, trackPageTelemetry } from "./helpers";

/*
 * At 390 px a failed save left focus on the button at the bottom of the dialog,
 * while the messages sat on the selects above, off screen. Every submit here
 * fails validation on the page, so nothing is saved.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

test.beforeEach(async ({ page }) => {
  await signInAs(page, "owner");
  await page.setViewportSize({ width: 390, height: 844 });
});

test("a failed lesson plan brings the learner select into view and focus", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await page.goto(`${SCHOOL}/lekcje`);
  await page.getByRole("button", { name: "Zaplanuj jazdę" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Zaplanuj jazdę" });

  await dialog.getByRole("button", { name: "Zaplanuj", exact: true }).click();

  const learner = dialog.getByRole("combobox", {
    name: "Kursant lub saldo godzin",
  });
  await expect(learner).toBeFocused();
  await expect(learner).toBeInViewport();
  await expect(
    dialog.getByText("Wybierz kursanta albo saldo godzin."),
  ).toBeInViewport();

  expectNoPageErrors(telemetry);
});

test("a failed exam brings the learner select into view and focus", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await page.goto(`${SCHOOL}/kursanci/egzaminy`);
  await page.getByRole("button", { name: "Dodaj egzamin" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Dodaj egzamin wewnętrzny" });

  await dialog.getByRole("button", { name: "Dodaj egzamin" }).click();

  const learner = dialog.getByRole("combobox", { name: "Kursant" });
  await expect(learner).toBeFocused();
  await expect(learner).toBeInViewport();
  await expect(dialog.getByText("Wybierz kursanta.")).toBeInViewport();
  // No time picker opened by itself over the messages: it waits for a tap.
  await expect(page.getByRole("dialog", { name: "Wybór godziny" })).toHaveCount(
    0,
  );

  expectNoPageErrors(telemetry);
});
