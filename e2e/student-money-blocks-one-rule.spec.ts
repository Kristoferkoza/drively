import { expect, test } from "@playwright/test";

import { signInAs } from "./auth-state";
import {
  demoPaperwork,
  expectNoPageErrors,
  trackPageTelemetry,
} from "./helpers";

/*
 * The office read "Kwoty widzi osoba z dostępem do finansów" on one block and
 * every instalment amount a few sections lower, and the risk's link opened the
 * tab at the top. The schedule is the front desk's data; only the online
 * checkout is finance's, and the two blocks now stand together.
 */
const SCHOOL = "/szkoly/warszawa-autowera";

test("the office reads one rule for money and the overdue risk lands on the schedule", async ({
  page,
}) => {
  const telemetry = trackPageTelemetry(page);
  await signInAs(page, "office");
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.goto(
    `${SCHOOL}/kursanci?szukaj=${encodeURIComponent(demoPaperwork.email)}`,
  );
  const card = await page
    .locator('a[href*="/kursanci/"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href") ?? "")
        .find((href) => /\/kursanci\/[0-9a-f-]{36}$/.test(href)),
    );
  expect(card, "the paperwork demo course").toBeTruthy();
  await page.goto(`${card}/podsumowanie`);

  // The seed gives this learner an overdue instalment.
  await page.getByRole("link", { name: "Sprawdź raty" }).click();
  await expect(page).toHaveURL(/\/formalnosci#harmonogram-rat$/);
  const schedule = page.locator("#harmonogram-rat");
  await expect(schedule).toBeInViewport();
  await expect(
    schedule.getByText("Harmonogram rat", { exact: true }),
  ).toBeVisible();
  await expect(schedule.getByText("Uzgodniono")).toBeVisible();

  // The block right above is the online checkout, and its notice is about that alone.
  const payments = page.locator("#zaplata-za-kurs");
  await expect(
    payments.getByText("Zapłata za kurs", { exact: true }),
  ).toBeVisible();
  await expect(
    payments.getByText(
      "Płatności online widzi osoba z dostępem do finansów szkoły.",
    ),
  ).toBeVisible();
  const [paymentsBox, scheduleBox] = await Promise.all([
    payments.boundingBox(),
    schedule.boundingBox(),
  ]);
  expect(scheduleBox!.y - (paymentsBox!.y + paymentsBox!.height)).toBeLessThan(
    40,
  );

  expectNoPageErrors(telemetry);
});
